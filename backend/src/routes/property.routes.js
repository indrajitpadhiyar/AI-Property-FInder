import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import Inquiry from "../model/inquiry.model.js";
import Property from "../model/property.model.js";

const router = Router();

const allowedCategories = new Set(["Buy", "Rent", "Villa", "Commercial"]);
const allowedFurnishing = new Set(["Unfurnished", "Semi-Furnished", "Fully Furnished", "Plug & Play"]);
const allowedPresets = new Set(["exterior_orbit", "interior_walkthrough", "full_tour"]);

function serializeProperty(doc) {
  return {
    id: doc.id,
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
    const items = await Property.find().sort({ createdAt: -1 }).limit(50);
    return res.json({
      properties: items.map(serializeProperty),
    });
  } catch (error) {
    return next(error);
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
    const safePreviews = Array.isArray(model3d?.previewPhotos)
      ? model3d.previewPhotos
          .filter((p) => typeof p === "string" && p.startsWith("data:image/"))
          .slice(0, 6)
      : [];

    if (safeAngles.length < 4) {
      return res.status(400).json({
        message: "Upload at least 4 overlapping angle photos to generate your property's 3D model.",
      });
    }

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
        enabled: true,
        capturePreset: safePreset,
        status: "queued",
        photoCount: safeAngles.length,
        angles: safeAngles,
        previewPhotos: safePreviews,
      },
    });

    return res.status(201).json({
      message: "Property published and 3D model generation queued.",
      property: serializeProperty(created),
    });
  } catch (error) {
    return next(error);
  }
});

function serializeInquiry(doc) {
  return {
    id: doc.id,
    propertyId: doc.propertyId,
    propertyTitle: doc.propertyTitle,
    propertyLocation: doc.propertyLocation,
    propertyPrice: doc.propertyPrice,
    brokerName: doc.brokerName,
    brokerRole: doc.brokerRole,
    brokerPhoto: doc.brokerPhoto,
    lastMessage: doc.lastMessage,
    messages: doc.messages || [],
    updatedAt: doc.updatedAt,
    createdAt: doc.createdAt,
  };
}

router.get("/inquiries", requireAuth, async (req, res, next) => {
  try {
    const items = await Inquiry.find({ user: req.userId }).sort({ updatedAt: -1 }).limit(50);
    return res.json({ inquiries: items.map(serializeInquiry) });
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
    let inquiry = await Inquiry.findOne({ user: req.userId, propertyId: propertyId.trim() });

    if (!inquiry) {
      const initialMessages = cleanMessage
        ? [
            { sender: "user", text: cleanMessage, createdAt: new Date() },
            {
              sender: "broker",
              text: `Hi! Thanks for your inquiry about ${propertyTitle.trim()}. I'm ${brokerName} — how can I help you with a visit or details?`,
              createdAt: new Date(),
            },
          ]
        : [
            {
              sender: "broker",
              text: `Hi! I'm ${brokerName}. Feel free to ask anything about ${propertyTitle.trim()}!`,
              createdAt: new Date(),
            },
          ];

      inquiry = await Inquiry.create({
        user: req.userId,
        propertyId: propertyId.trim(),
        propertyTitle: propertyTitle.trim(),
        propertyLocation: String(propertyLocation).trim(),
        propertyPrice: String(propertyPrice).trim(),
        brokerName: String(brokerName).trim() || "LandHub Advisor",
        brokerRole: String(brokerRole).trim() || "Verified Property Advisor",
        brokerPhoto: String(brokerPhoto).trim(),
        lastMessage: initialMessages[initialMessages.length - 1].text,
        messages: initialMessages,
      });
    } else if (cleanMessage) {
      inquiry.messages.push({ sender: "user", text: cleanMessage, createdAt: new Date() });
      inquiry.lastMessage = cleanMessage;
      await inquiry.save();
    }

    return res.status(201).json({
      message: "Inquiry saved.",
      inquiry: serializeInquiry(inquiry),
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
    let inquiry = await Inquiry.findOne({ user: req.userId, propertyId: propertyId.trim() });

    if (!inquiry) {
      inquiry = await Inquiry.create({
        user: req.userId,
        propertyId: propertyId.trim(),
        propertyTitle: String(propertyTitle).trim(),
        propertyLocation: String(propertyLocation).trim(),
        propertyPrice: String(propertyPrice).trim(),
        brokerName: String(brokerName).trim() || "LandHub Advisor",
        brokerRole: String(brokerRole).trim() || "Verified Property Advisor",
        brokerPhoto: String(brokerPhoto).trim(),
        lastMessage: cleanText,
        messages: [
          { sender: "user", text: cleanText, createdAt: new Date() },
          {
            sender: "broker",
            text: `Thanks for reaching out about ${String(propertyTitle).trim()}! I've received your message and will share details shortly.`,
            createdAt: new Date(),
          },
        ],
      });
      inquiry.lastMessage = inquiry.messages[inquiry.messages.length - 1].text;
      await inquiry.save();
    } else {
      inquiry.messages.push({ sender: "user", text: cleanText, createdAt: new Date() });
      inquiry.lastMessage = cleanText;
      await inquiry.save();
    }

    return res.status(201).json({
      message: "Message sent.",
      inquiry: serializeInquiry(inquiry),
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
