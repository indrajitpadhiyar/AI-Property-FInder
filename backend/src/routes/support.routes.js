import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import SupportRequest from "../model/support.model.js";

const router = Router();
const limit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 });

router.post("/", limit, async (req, res) => {
  const { name, email, subject, message } = req.body ?? {};
  if (![name, email, subject, message].every(value => typeof value === "string")) {
    return res.status(400).json({ message: "All fields are required." });
  }
  const request = new SupportRequest({ name, email, subject, message });
  try {
    await request.save();
  } catch (error) {
    if (error.name !== "ValidationError") throw error;
    return res.status(400).json({ message: "Check your email and complete all fields." });
  }
  res.status(201).json({ id: request.id });
});

export default router;

