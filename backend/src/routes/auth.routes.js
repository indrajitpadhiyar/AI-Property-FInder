import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
  changePassword,
  getMe,
  googleAuth,
  googleCallback,
  login,
  register,
  submitIdVerification,
  updateMe,
} from "../controller/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateCredentials, validateUsername } from "../middleware/auth.validation.js";

const router = Router();
router.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    skipSuccessfulRequests: true,
    message: { message: "Too many attempts. Try again later." },
  })
);

router.post("/register", validateCredentials, validateUsername, register);
router.post("/login", validateCredentials, login);
router.get("/me", requireAuth, getMe);
router.patch("/me", requireAuth, updateMe);
router.post("/change-password", requireAuth, changePassword);
router.post("/verify-id", requireAuth, submitIdVerification);

router.get("/google", googleAuth);
router.get("/google/callback", googleCallback);

export default router;
