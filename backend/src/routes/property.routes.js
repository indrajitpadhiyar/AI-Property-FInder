import axios from "axios";
import mongoose from "mongoose";
import { Router } from "express";
import { getRedisClient } from "../config/redis.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import Inquiry from "../model/inquiry.model.js";
import Property from "../model/property.model.js";
import { uploadPropertyImage } from "../services/cloudinary.service.js";
import { cacheInquiryMeta, emitInquiryUpdate, invalidateInquiryMeta } from "../socket/chat.socket.js";
import { decryptChatAtRest, encryptChatAtRest } from "../utils/chatCrypto.js";

const router = Router();

const allowedCategories = new Set(["Buy", "Rent", "Villa", "Commercial"]);
const allowedFurnishing = new Set(["Unfurnished", "Semi-Furnished", "Fully Furnished", "Plug & Play"]);
const allowedPresets = new Set(["exterior_orbit", "interior_walkthrough", "full_tour"]);

function serializeProperty(doc) {
  const ownerDoc = doc.owner && typeof doc.owner === "object" && doc.owner.username ? doc.owner : null;
  return {
    id: doc.id,
    ownerId: ownerDoc ? ownerDoc.id : doc.owner ? String(doc.owner) : "",
    title: doc.title,
    location: doc.location,
    city: doc.city,
    category: doc.category,
    priceLabel: doc.priceLabel,
    priceValue: doc.priceValue,
    beds: doc.beds,
    area: doc.area,
    furnishing: doc.furnishing,
    highlights: doc.highlights,
    description: doc.description,
    coordinates:
      typeof doc.coordinates?.lat === "number" && typeof doc.coordinates?.lng === "number"
        ? {
            lat: doc.coordinates.lat,
            lng: doc.coordinates.lng,
            formattedAddress: doc.coordinates.formattedAddress || "",
          }
        : null,
    image: doc.model3d?.previewPhotos?.[0] || "",
    broker: ownerDoc
      ? {
          name: ownerDoc.username,
          role: "Property Owner",
          photo: ownerDoc.avatar || "",
          publicKey: ownerDoc.e2eePublicKey || "",
        }
      : undefined,
    model3d: {
      enabled: Boolean(doc.model3d?.enabled ?? true),
      capturePreset: doc.model3d?.capturePreset || "full_tour",
      status: doc.model3d?.status || "queued",
      photoCount: doc.model3d?.photoCount || 0,
      angles: doc.model3d?.angles || [],
      previewPhotos: doc.model3d?.previewPhotos || [],
    },
    createdAt: doc.createdAt,
  };
}

router.get("/properties", async (req, res, next) => {
  try {
    const items = await Property.find()
      .populate("owner", "username avatar e2eePublicKey")
      .sort({ createdAt: -1 })
      .limit(50);
    return res.json({
      properties: items.map(serializeProperty),
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/properties/:id", async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid property ID." });
    }
    const item = await Property.findById(req.params.id).populate("owner", "username avatar e2eePublicKey");
    if (!item) {
      return res.status(404).json({ message: "Property not found." });
    }
    return res.json({ property: serializeProperty(item) });
  } catch (error) {
    return next(error);
  }
});

router.delete("/properties/:id", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid property ID." });
    }
    const deleted = await Property.findOneAndDelete({
      _id: req.params.id,
      owner: req.userId,
    });
    if (!deleted) {
      return res.status(404).json({ message: "Property not found or not authorized." });
    }
    try {
      const redis = getRedisClient();
      await redis.del(`nearby:v2:${req.params.id}`);
    } catch {
      // Non-fatal cache error
    }
    return res.json({ ok: true, id: req.params.id });
  } catch (error) {
    return next(error);
  }
});

function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function formatDistance(meters) {
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function classifyOverpassElement(tags = {}) {
  if (
    tags.highway === "motorway" ||
    tags.highway === "trunk" ||
    tags.highway === "primary" ||
    tags.highway === "secondary"
  ) {
    return "highway";
  }
  if (tags.amenity === "school") return "school";
  if (tags.amenity === "college" || tags.amenity === "university") return "college";
  if (tags.shop === "mall" || tags.shop === "department_store" || tags.shop === "supermarket") {
    return "mall";
  }
  if (tags.amenity === "hospital" || tags.amenity === "clinic") return "hospital";
  if (
    tags.railway === "station" ||
    tags.railway === "subway_entrance" ||
    tags.amenity === "bus_station" ||
    tags.public_transport === "station"
  ) {
    return "transit";
  }
  return null;
}

async function fetchNominatimNearbyCategory(lat, lng, queryTerm, category) {
  try {
    const delta = 0.055; // ~5-6 km bounding box
    const res = await axios.get("https://nominatim.openstreetmap.org/search", {
      params: {
        format: "jsonv2",
        q: queryTerm,
        viewbox: `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`,
        bounded: 1,
        limit: 3,
      },
      headers: { "User-Agent": "LandHub-PropertyFinder/1.0" },
      timeout: 5000,
    });
    const list = Array.isArray(res.data) ? res.data : [];
    return list
      .map((entry) => {
        const elLat = Number(entry.lat);
        const elLng = Number(entry.lon);
        const name = String(entry.name || entry.display_name?.split(",")[0] || "").trim();
        if (!name || !Number.isFinite(elLat) || !Number.isFinite(elLng)) return null;
        const dist = haversineMeters(lat, lng, elLat, elLng);
        return {
          category,
          name,
          distanceMeters: dist,
          distanceLabel: formatDistance(dist),
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

router.get("/properties/:id/nearby", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid property ID." });
    }

    const cacheKey = `nearby:v2:${req.params.id}`;
    try {
      const redis = getRedisClient();
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(JSON.parse(cached));
      }
    } catch {
      // Cache miss or unavailable
    }

    const item = await Property.findById(req.params.id).select("location city coordinates");
    if (!item) {
      return res.status(404).json({ message: "Property not found." });
    }

    let lat = item.coordinates?.lat;
    let lng = item.coordinates?.lng;

    if (typeof lat !== "number" || typeof lng !== "number") {
      const geoRes = await axios.get("https://nominatim.openstreetmap.org/search", {
        params: {
          format: "jsonv2",
          limit: 1,
          q: `${item.location}, ${item.city}`,
        },
        headers: { "User-Agent": "LandHub-PropertyFinder/1.0" },
        timeout: 6000,
      });
      const first = Array.isArray(geoRes.data) ? geoRes.data[0] : null;
      if (first) {
        lat = Number(first.lat);
        lng = Number(first.lon);
      }
    }

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.json({ coordinates: null, places: [] });
    }

    const grouped = {
      highway: new Map(),
      school: new Map(),
      college: new Map(),
      mall: new Map(),
      hospital: new Map(),
      transit: new Map(),
    };

    const addCandidate = (candidate) => {
      if (!candidate?.category || !candidate?.name) return;
      const key = candidate.name.toLowerCase();
      const existing = grouped[candidate.category].get(key);
      if (!existing || candidate.distanceMeters < existing.distanceMeters) {
        grouped[candidate.category].set(key, candidate);
      }
    };

    try {
      const query = `
        [out:json][timeout:10];
        (
          way(around:5000,${lat},${lng})["highway"~"^(motorway|trunk|primary|secondary)$"];
          nwr(around:5000,${lat},${lng})["amenity"~"^(school|college|university|hospital|clinic|bus_station)$"]["name"];
          nwr(around:5000,${lat},${lng})["shop"~"^(mall|department_store|supermarket)$"]["name"];
          nwr(around:5000,${lat},${lng})["railway"~"^(station|subway_entrance)$"]["name"];
        );
        out center 80;
      `;

      const overpassRes = await axios.post("https://overpass-api.de/api/interpreter", query, {
        headers: { "Content-Type": "text/plain", "User-Agent": "LandHub-PropertyFinder/1.0" },
        timeout: 11000,
      });

      const elements = Array.isArray(overpassRes.data?.elements) ? overpassRes.data.elements : [];
      for (const el of elements) {
        const category = classifyOverpassElement(el.tags);
        const name = String(el.tags?.name || el.tags?.ref || "").trim();
        const elLat = el.lat ?? el.center?.lat;
        const elLng = el.lon ?? el.center?.lon;
        if (!category || !name || typeof elLat !== "number" || typeof elLng !== "number") continue;
        const dist = haversineMeters(lat, lng, elLat, elLng);
        addCandidate({
          category,
          name,
          distanceMeters: dist,
          distanceLabel: formatDistance(dist),
        });
      }
    } catch {
      // Fall through to Nominatim fallback below
    }

    // Fallback to Nominatim bounded search for any missing categories (e.g. if Overpass timed out)
    const fallbackLookups = [
      ["school", "school"],
      ["college", "college"],
      ["mall", "shopping mall"],
      ["hospital", "hospital"],
      ["transit", "railway station"],
    ].filter(([cat]) => grouped[cat].size === 0);

    if (fallbackLookups.length > 0) {
      const fallbackResults = await Promise.all(
        fallbackLookups.map(([cat, term]) => fetchNominatimNearbyCategory(lat, lng, term, cat))
      );
      fallbackResults.flat().forEach(addCandidate);
    }

    const places = Object.values(grouped).flatMap((map) =>
      Array.from(map.values())
        .sort((a, b) => a.distanceMeters - b.distanceMeters)
        .slice(0, 2)
    );

    const payload = {
      coordinates: { lat, lng },
      places,
    };

    if (places.length > 0) {
      try {
        const redis = getRedisClient();
        await redis.set(cacheKey, JSON.stringify(payload), "EX", 86400);
      } catch {
        // Non-fatal cache error
      }
    }

    return res.json(payload);
  } catch {
    return res.json({ coordinates: null, places: [] });
  }
});

router.post("/properties/upload-image", requireAuth, async (req, res) => {
  const image = req.body?.image;
  if (typeof image !== "string" || (!image.startsWith("data:image/") && !image.startsWith("https://"))) {
    return res.status(400).json({ message: "Provide a valid image file." });
  }
  try {
    const url = await uploadPropertyImage(image);
    return res.status(201).json({ url });
  } catch (error) {
    console.error("Cloudinary upload failed:", error?.response?.data?.error?.message || error.message);
    return res.status(502).json({ message: "Could not upload image to Cloudinary. Please try again." });
  }
});

// Phone verification is currently pending/optional; requireAuth still protects posting & inquiries.
router.post("/properties", requireAuth, async (req, res, next) => {
  try {
    const {
      title,
      location,
      city,
      category,
      priceLabel,
      priceValue,
      beds,
      area,
      furnishing,
      highlights,
      description,
      coordinates,
      model3d,
    } = req.body ?? {};

    if (
      ![title, location, city, priceLabel, beds, area, description].every(
        (v) => typeof v === "string" && v.trim().length > 0
      )
    ) {
      return res.status(400).json({ message: "Please complete all required property fields." });
    }

    const safeCategory = allowedCategories.has(category) ? category : "Buy";
    const safeFurnishing = allowedFurnishing.has(furnishing) ? furnishing : "Semi-Furnished";
    const safeHighlights = Array.isArray(highlights)
      ? highlights.filter((h) => typeof h === "string" && h.trim()).map((h) => h.trim()).slice(0, 8)
      : [];
    const parsedPrice = Number(priceValue);

    const safePreset = allowedPresets.has(model3d?.capturePreset) ? model3d.capturePreset : "full_tour";
    const safeAngles = Array.isArray(model3d?.angles)
      ? model3d.angles.filter((a) => typeof a === "string" && a.trim()).slice(0, 12)
      : [];
    const rawPreviews = Array.isArray(model3d?.previewPhotos)
      ? model3d.previewPhotos
          .filter((p) => typeof p === "string" && (p.startsWith("data:image/") || p.startsWith("https://")))
          .slice(0, 12)
      : [];

    if (rawPreviews.length === 0 && safeAngles.length === 0) {
      return res.status(400).json({
        message: "Upload at least 1 property photo or scan frames to publish.",
      });
    }

    const uploadedPreviews = await Promise.all(
      rawPreviews.map(async (img) => {
        try {
          return await uploadPropertyImage(img);
        } catch (uploadError) {
          const status = uploadError?.response?.status;
          const reason = uploadError?.response?.data?.error?.message || uploadError.message;
          console.error("Cloudinary upload failed:", status || "ERR", reason);
          if (status === 401 || status === 403) {
            // Fall back to compact WebP data URI if the Cloudinary API key lacks create permission.
            return img;
          }
          throw uploadError;
        }
      })
    );

    const photoCount = uploadedPreviews.length || safeAngles.length;

    const parsedLat = Number(coordinates?.lat);
    const parsedLng = Number(coordinates?.lng);
    const safeCoordinates =
      Number.isFinite(parsedLat) &&
      Number.isFinite(parsedLng) &&
      parsedLat >= -90 &&
      parsedLat <= 90 &&
      parsedLng >= -180 &&
      parsedLng <= 180
        ? {
            lat: parsedLat,
            lng: parsedLng,
            formattedAddress:
              typeof coordinates?.formattedAddress === "string"
                ? coordinates.formattedAddress.trim().slice(0, 240)
                : "",
          }
        : undefined;

    const created = await Property.create({
      owner: req.userId,
      title: title.trim(),
      location: location.trim(),
      city: city.trim(),
      category: safeCategory,
      priceLabel: priceLabel.trim(),
      priceValue: Number.isFinite(parsedPrice) && parsedPrice >= 0 ? parsedPrice : 0,
      beds: beds.trim(),
      area: area.trim(),
      furnishing: safeFurnishing,
      highlights: safeHighlights,
      description: description.trim(),
      ...(safeCoordinates ? { coordinates: safeCoordinates } : {}),
      model3d: {
        enabled: photoCount >= 1,
        capturePreset: safePreset,
        status: photoCount >= 4 ? "queued" : "processing",
        photoCount,
        angles: safeAngles,
        previewPhotos: uploadedPreviews,
      },
    });
    await created.populate("owner", "username avatar e2eePublicKey");

    return res.status(201).json({
      message: "Property published and 3D model generation queued.",
      property: serializeProperty(created),
    });
  } catch (error) {
    return next(error);
  }
});

export function refId(ref) {
  if (!ref) return "";
  if (typeof ref.toHexString === "function") return ref.toHexString();
  if (typeof ref === "object") return String(ref._id || ref.id || "");
  return String(ref);
}

export function serializeInquiry(doc, viewerId) {
  const userDoc = doc.user && typeof doc.user === "object" && doc.user.username ? doc.user : null;
  const ownerDoc = doc.owner && typeof doc.owner === "object" && doc.owner.username ? doc.owner : null;
  const userId = refId(doc.user);
  const ownerId = refId(doc.owner);
  const isOwnerView = Boolean(ownerId && viewerId && ownerId === String(viewerId));
  return {
    id: doc.id,
    userId,
    ownerId,
    isOwnerView,
    buyerName: userDoc?.username || doc.buyerName || "Property Seeker",
    buyerPhoto: userDoc?.avatar || doc.buyerPhoto || "",
    buyerPublicKey: userDoc?.e2eePublicKey || "",
    propertyId: doc.propertyId,
    propertyTitle: doc.propertyTitle,
    propertyLocation: doc.propertyLocation,
    propertyPrice: doc.propertyPrice,
    brokerName: ownerDoc?.username || doc.brokerName || "Property Owner",
    brokerRole: ownerDoc ? "Property Owner" : doc.brokerRole || "Property Owner",
    brokerPhoto: ownerDoc?.avatar || doc.brokerPhoto || "",
    ownerPublicKey: ownerDoc?.e2eePublicKey || "",
    lastMessage: decryptChatAtRest(doc.lastMessage),
    unreadCount: isOwnerView ? doc.unreadByOwner || 0 : doc.unreadByUser || 0,
    messages: (doc.messages || []).map((m) => ({
      ...(typeof m.toObject === "function" ? m.toObject() : m),
      text: decryptChatAtRest(m.text),
    })),
    updatedAt: doc.updatedAt,
    createdAt: doc.createdAt,
  };
}

router.get("/inquiries", requireAuth, async (req, res, next) => {
  try {
    const ownedProps = await Property.find({ owner: req.userId }).select("_id");
    const ownedPropIds = ownedProps.map((p) => p.id);
    const items = await Inquiry.find({
      deletedBy: { $ne: req.userId },
      $or: [
        { user: req.userId },
        { owner: req.userId },
        ...(ownedPropIds.length > 0 ? [{ propertyId: { $in: ownedPropIds } }] : []),
      ],
    })
      .populate("user", "username avatar e2eePublicKey")
      .populate("owner", "username avatar e2eePublicKey")
      .sort({ updatedAt: -1 })
      .limit(50);

    const missingOwnerPropIds = items
      .filter((doc) => !doc.owner && mongoose.Types.ObjectId.isValid(doc.propertyId))
      .map((doc) => doc.propertyId);

    if (missingOwnerPropIds.length > 0) {
      const props = await Property.find({ _id: { $in: missingOwnerPropIds } }).populate(
        "owner",
        "username avatar"
      );
      const propMap = new Map(props.map((p) => [p.id, p]));
      await Promise.all(
        items.map(async (doc) => {
          if (!doc.owner && propMap.has(doc.propertyId)) {
            const prop = propMap.get(doc.propertyId);
            if (prop?.owner) {
              doc.owner = prop.owner;
              doc.brokerName = prop.owner.username || doc.brokerName;
              doc.brokerRole = "Property Owner";
              doc.brokerPhoto = prop.owner.avatar || doc.brokerPhoto;
              await doc.save();
            }
          }
        })
      );
    }

    const realThreads = items.filter((doc) => {
      const uid = refId(doc.user);
      const oid = refId(doc.owner);
      return !oid || uid !== oid;
    });

    realThreads.forEach((doc) => {
      cacheInquiryMeta(doc);
    });
    return res.json({ inquiries: realThreads.map((doc) => serializeInquiry(doc, req.userId)) });
  } catch (error) {
    return next(error);
  }
});

router.delete("/inquiries/:id", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid inquiry ID." });
    }
    const inquiry = await Inquiry.findOne({
      _id: req.params.id,
      $or: [{ user: req.userId }, { owner: req.userId }],
    });
    if (!inquiry) {
      return res.status(404).json({ message: "Inquiry not found." });
    }
    const alreadyDeleted = (inquiry.deletedBy || []).some((id) => String(id) === String(req.userId));
    if (!alreadyDeleted) {
      inquiry.deletedBy = [...(inquiry.deletedBy || []), req.userId];
    }
    if (inquiry.owner && refId(inquiry.owner) === String(req.userId)) {
      inquiry.unreadByOwner = 0;
    } else {
      inquiry.unreadByUser = 0;
    }
    await inquiry.save();

    const io = req.app.get("io");
    if (io) {
      io.to(`user:${req.userId}`).emit("chat:inquiry_deleted", { id: req.params.id });
    }

    return res.json({ ok: true, id: req.params.id });
  } catch (error) {
    return next(error);
  }
});

router.post("/inquiries/:id/read", requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid inquiry ID." });
    }
    const inquiry = await Inquiry.findOne({
      _id: req.params.id,
      $or: [{ user: req.userId }, { owner: req.userId }],
    });
    if (!inquiry) {
      return res.status(404).json({ message: "Inquiry not found." });
    }
    if (inquiry.owner && refId(inquiry.owner) === String(req.userId)) {
      inquiry.unreadByOwner = 0;
    } else {
      inquiry.unreadByUser = 0;
    }
    await inquiry.save();
    await inquiry.populate([
      { path: "user", select: "username avatar e2eePublicKey" },
      { path: "owner", select: "username avatar e2eePublicKey" },
    ]);
    cacheInquiryMeta(inquiry);
    return res.json({ inquiry: serializeInquiry(inquiry, req.userId) });
  } catch (error) {
    return next(error);
  }
});

router.post("/inquiries", requireAuth, async (req, res, next) => {
  try {
    const {
      propertyId,
      propertyTitle,
      propertyLocation = "",
      propertyPrice = "",
      brokerName = "LandHub Advisor",
      brokerRole = "Verified Property Advisor",
      brokerPhoto = "",
      message,
    } = req.body ?? {};

    if (typeof propertyId !== "string" || !propertyId.trim() || typeof propertyTitle !== "string" || !propertyTitle.trim()) {
      return res.status(400).json({ message: "Property details are required." });
    }

    const cleanMessage = typeof message === "string" ? message.trim() : "";
    let propertyDoc = null;
    if (mongoose.Types.ObjectId.isValid(propertyId.trim())) {
      propertyDoc = await Property.findById(propertyId.trim()).populate("owner", "username avatar");
    }
    const ownerId = propertyDoc?.owner?.id || (propertyDoc?.owner ? String(propertyDoc.owner) : null);
    const resolvedBrokerName = propertyDoc?.owner?.username || String(brokerName).trim() || "LandHub Advisor";
    const resolvedBrokerRole = propertyDoc?.owner ? "Property Owner" : String(brokerRole).trim() || "Verified Property Advisor";
    const resolvedBrokerPhoto = propertyDoc?.owner?.avatar || String(brokerPhoto).trim();

    let inquiry = await Inquiry.findOne({ user: req.userId, propertyId: propertyId.trim() });

    if (!inquiry) {
      const storedText = cleanMessage ? encryptChatAtRest(cleanMessage) : "";
      const initialMessages = cleanMessage
        ? [{ sender: "user", text: storedText, createdAt: new Date() }]
        : [
            {
              sender: "broker",
              text: encryptChatAtRest(
                `Hi! I'm ${resolvedBrokerName}. Feel free to ask anything about ${propertyTitle.trim()}!`
              ),
              createdAt: new Date(),
            },
          ];

      inquiry = await Inquiry.create({
        user: req.userId,
        owner: ownerId,
        buyerName: req.user?.username || "Property Seeker",
        buyerPhoto: req.user?.avatar || "",
        propertyId: propertyId.trim(),
        propertyTitle: propertyTitle.trim(),
        propertyLocation: String(propertyLocation).trim(),
        propertyPrice: String(propertyPrice).trim(),
        brokerName: resolvedBrokerName,
        brokerRole: resolvedBrokerRole,
        brokerPhoto: resolvedBrokerPhoto,
        lastMessage: initialMessages[initialMessages.length - 1].text,
        unreadByOwner: cleanMessage && ownerId && String(ownerId) !== String(req.userId) ? 1 : 0,
        messages: initialMessages,
      });
    } else {
      if (!inquiry.owner && ownerId) {
        inquiry.owner = ownerId;
        inquiry.brokerName = resolvedBrokerName;
        inquiry.brokerRole = resolvedBrokerRole;
        inquiry.brokerPhoto = resolvedBrokerPhoto;
      }
      if (cleanMessage) {
        const storedText = encryptChatAtRest(cleanMessage);
        inquiry.messages.push({ sender: "user", text: storedText, createdAt: new Date() });
        inquiry.lastMessage = storedText;
        inquiry.deletedBy = [];
        if (inquiry.owner && String(inquiry.owner) !== String(req.userId)) {
          inquiry.unreadByOwner = (inquiry.unreadByOwner || 0) + 1;
        }
      } else {
        inquiry.deletedBy = (inquiry.deletedBy || []).filter((id) => String(id) !== String(req.userId));
      }
      await inquiry.save();
    }

    if (cleanMessage || (inquiry.owner && refId(inquiry.owner) !== String(req.userId))) {
      await inquiry.populate([
        { path: "user", select: "username avatar" },
        { path: "owner", select: "username avatar" },
      ]);
      cacheInquiryMeta(inquiry);
      emitInquiryUpdate(req.app.get("io"), inquiry, req.user, {
        notify: Boolean(cleanMessage),
        text: cleanMessage || inquiry.lastMessage,
        senderId: req.userId,
      });
    } else {
      await inquiry.populate([
        { path: "user", select: "username avatar" },
        { path: "owner", select: "username avatar" },
      ]);
      cacheInquiryMeta(inquiry);
    }

    return res.status(201).json({
      message: "Inquiry saved.",
      inquiry: serializeInquiry(inquiry, req.userId),
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/chat/messages", requireAuth, async (req, res, next) => {
  try {
    const {
      propertyId,
      propertyTitle = "Property Inquiry",
      propertyLocation = "",
      propertyPrice = "",
      brokerName = "LandHub Advisor",
      brokerRole = "Verified Property Advisor",
      brokerPhoto = "",
      text,
    } = req.body ?? {};

    if (typeof propertyId !== "string" || !propertyId.trim() || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ message: "Property ID and message text are required." });
    }

    const cleanText = text.trim();
    const { inquiryId } = req.body ?? {};
    let inquiry =
      inquiryId && mongoose.Types.ObjectId.isValid(inquiryId)
        ? await Inquiry.findOne({ _id: inquiryId, $or: [{ user: req.userId }, { owner: req.userId }] })
        : await Inquiry.findOne({ user: req.userId, propertyId: propertyId.trim() });

    const storedText = encryptChatAtRest(cleanText);
    if (!inquiry) {
      let propertyDoc = null;
      if (mongoose.Types.ObjectId.isValid(propertyId.trim())) {
        propertyDoc = await Property.findById(propertyId.trim()).populate("owner", "username avatar");
      }
      const ownerId = propertyDoc?.owner?.id || (propertyDoc?.owner ? String(propertyDoc.owner) : null);
      inquiry = await Inquiry.create({
        user: req.userId,
        owner: ownerId,
        buyerName: req.user?.username || "Property Seeker",
        buyerPhoto: req.user?.avatar || "",
        propertyId: propertyId.trim(),
        propertyTitle: String(propertyTitle).trim(),
        propertyLocation: String(propertyLocation).trim(),
        propertyPrice: String(propertyPrice).trim(),
        brokerName: propertyDoc?.owner?.username || String(brokerName).trim() || "LandHub Advisor",
        brokerRole: propertyDoc?.owner ? "Property Owner" : String(brokerRole).trim() || "Verified Property Advisor",
        brokerPhoto: propertyDoc?.owner?.avatar || String(brokerPhoto).trim(),
        lastMessage: storedText,
        unreadByOwner: ownerId && String(ownerId) !== String(req.userId) ? 1 : 0,
        messages: [{ sender: "user", text: storedText, createdAt: new Date() }],
      });
    } else {
      if (!inquiry.owner && mongoose.Types.ObjectId.isValid(propertyId.trim())) {
        const propertyDoc = await Property.findById(propertyId.trim()).populate("owner", "username avatar");
        if (propertyDoc?.owner) {
          inquiry.owner = propertyDoc.owner.id || propertyDoc.owner;
          inquiry.brokerName = propertyDoc.owner.username || inquiry.brokerName;
          inquiry.brokerRole = "Property Owner";
          inquiry.brokerPhoto = propertyDoc.owner.avatar || inquiry.brokerPhoto;
        }
      }
      const isOwnerSender = Boolean(inquiry.owner && String(inquiry.owner) === String(req.userId));
      inquiry.messages.push({ sender: isOwnerSender ? "broker" : "user", text: storedText, createdAt: new Date() });
      inquiry.lastMessage = storedText;
      inquiry.deletedBy = [];
      if (isOwnerSender) {
        inquiry.unreadByUser = (inquiry.unreadByUser || 0) + 1;
        inquiry.unreadByOwner = 0;
      } else if (inquiry.owner) {
        inquiry.unreadByOwner = (inquiry.unreadByOwner || 0) + 1;
        inquiry.unreadByUser = 0;
      }
      await inquiry.save();
    }

    await inquiry.populate([
      { path: "user", select: "username avatar e2eePublicKey" },
      { path: "owner", select: "username avatar e2eePublicKey" },
    ]);
    cacheInquiryMeta(inquiry);

    emitInquiryUpdate(req.app.get("io"), inquiry, req.user, {
      notify: true,
      text: cleanText,
      senderId: req.userId,
    });

    return res.status(201).json({
      message: "Message sent.",
      inquiry: serializeInquiry(inquiry, req.userId),
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
