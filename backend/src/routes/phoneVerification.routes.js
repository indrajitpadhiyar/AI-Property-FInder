import { Router } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import {
  getPhoneVerificationStatus,
  resendPhoneOtp,
  sendPhoneOtp,
  verifyPhoneOtp,
} from "../controller/phoneVerification.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

const otpActionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  keyGenerator: (req) => req.userId || ipKeyGenerator(req.ip),
  message: { message: "Too many verification requests. Please try again in 15 minutes." },
});

router.use(requireAuth);

router.get("/status", getPhoneVerificationStatus);
router.post("/send", otpActionLimiter, sendPhoneOtp);
router.post("/resend", otpActionLimiter, resendPhoneOtp);
router.post("/verify", otpActionLimiter, verifyPhoneOtp);

export default router;
