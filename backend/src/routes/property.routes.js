import mongoose from "mongoose";
import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import Inquiry from "../model/inquiry.model.js";
import Property from "../model/property.model.js";
import { uploadPropertyImage } from "../services/cloudinary.service.js";
import { cacheInquiryMeta, emitInquiryUpdate, invalidateInquiryMeta } from "../socket/chat.socket.js";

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
    image: doc.model3d?.previewPhotos?.[0] || "",
    broker: ownerDoc
      ? {
          name: ownerDoc.username,
          role: "Property Owner",
          photo: ownerDoc.avatar || "",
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
      .populate("owner", "username avatar")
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
    const item = await Property.findById(req.params.id).populate("owner", "username avatar");
    if (!item) {
      return res.status(404).json({ message: "Property not found." });
    }
    return res.json({ property: serializeProperty(item) });
  } catch (error) {
    return next(error);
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
      model3d: {
        enabled: photoCount >= 1,
        capturePreset: safePreset,
        status: photoCount >= 4 ? "queued" : "processing",
        photoCount,
        angles: safeAngles,
        previewPhotos: uploadedPreviews,
      },
    });
    await created.populate("owner", "username avatar");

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
    propertyId: doc.propertyId,
    propertyTitle: doc.propertyTitle,
    propertyLocation: doc.propertyLocation,
    propertyPrice: doc.propertyPrice,
    brokerName: ownerDoc?.username || doc.brokerName || "Property Owner",
    brokerRole: ownerDoc ? "Property Owner" : doc.brokerRole || "Property Owner",
    brokerPhoto: ownerDoc?.avatar || doc.brokerPhoto || "",
    lastMessage: doc.lastMessage,
    unreadCount: isOwnerView ? doc.unreadByOwner || 0 : doc.unreadByUser || 0,
    messages: doc.messages || [],
    updatedAt: doc.updatedAt,
    createdAt: doc.createdAt,
  };
}

router.get("/inquiries", requireAuth, async (req, res, next) => {
  try {
    const ownedProps = await Property.find({ owner: req.userId }).select("_id");
    const ownedPropIds = ownedProps.map((p) => p.id);
    const items = await Inquiry.find({
      $or: [
        { user: req.userId },
        { owner: req.userId },
        ...(ownedPropIds.length > 0 ? [{ propertyId: { $in: ownedPropIds } }] : []),
      ],
    })
      .populate("user", "username avatar")
      .populate("owner", "username avatar")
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
    const deleted = await Inquiry.findOneAndDelete({
      _id: req.params.id,
      $or: [{ user: req.userId }, { owner: req.userId }],
    });
    if (!deleted) {
      return res.status(404).json({ message: "Inquiry not found." });
    }
    await invalidateInquiryMeta(req.params.id);

    const io = req.app.get("io");
    if (io) {
      const buyerId = refId(deleted.user);
      const ownerId = refId(deleted.owner);
      if (buyerId) io.to(`user:${buyerId}`).emit("chat:inquiry_deleted", { id: req.params.id });
      if (ownerId && ownerId !== buyerId) {
        io.to(`user:${ownerId}`).emit("chat:inquiry_deleted", { id: req.params.id });
      }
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
      { path: "user", select: "username avatar" },
      { path: "owner", select: "username avatar" },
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
      const initialMessages = cleanMessage
        ? [{ sender: "user", text: cleanMessage, createdAt: new Date() }]
        : [
            {
              sender: "broker",
              text: `Hi! I'm ${resolvedBrokerName}. Feel free to ask anything about ${propertyTitle.trim()}!`,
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
        inquiry.messages.push({ sender: "user", text: cleanMessage, createdAt: new Date() });
        inquiry.lastMessage = cleanMessage;
        if (inquiry.owner && String(inquiry.owner) !== String(req.userId)) {
          inquiry.unreadByOwner = (inquiry.unreadByOwner || 0) + 1;
        }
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
        lastMessage: cleanText,
        unreadByOwner: ownerId && String(ownerId) !== String(req.userId) ? 1 : 0,
        messages: [{ sender: "user", text: cleanText, createdAt: new Date() }],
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
      inquiry.messages.push({ sender: isOwnerSender ? "broker" : "user", text: cleanText, createdAt: new Date() });
      inquiry.lastMessage = cleanText;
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
      { path: "user", select: "username avatar" },
      { path: "owner", select: "username avatar" },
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
