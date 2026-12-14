import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { register, login } from "../controller/auth.controller.js";
import { validateCredentials, validateUsername } from "../middleware/auth.validation.js";

const router = Router();
router.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skipSuccessfulRequests: true,
  message: { message: "Too many attempts. Try again later." },
}));
router.post("/register", validateCredentials, validateUsername, register);
router.post("/login", validateCredentials, login);

export default router;
