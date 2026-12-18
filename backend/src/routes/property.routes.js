import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requirePhoneVerified } from "../middleware/phoneVerification.middleware.js";

const router = Router();

// Protected property publishing, inquiry, and chat endpoints requiring verified mobile numbers.
router.post("/properties", requireAuth, requirePhoneVerified, (req, res) => {
  res.status(201).json({
    message: "Property publishing access verified.",
    ownerId: req.userId,
  });
});

router.post("/inquiries", requireAuth, requirePhoneVerified, (req, res) => {
  res.status(201).json({
    message: "Property inquiry access verified.",
    userId: req.userId,
  });
});

router.post("/chat/messages", requireAuth, requirePhoneVerified, (req, res) => {
  res.status(201).json({
    message: "Chat access verified.",
    senderId: req.userId,
  });
});

export default router;
