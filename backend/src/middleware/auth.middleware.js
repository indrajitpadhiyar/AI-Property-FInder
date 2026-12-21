import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../env/env.js";
import User from "../model/user.model.js";
import { AUTH_COOKIE_NAME, getCookieValue } from "../utils/cookies.js";

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  const bearerToken = header && header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const cookieToken = getCookieValue(req, AUTH_COOKIE_NAME);
  const token = bearerToken || cookieToken;

  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.purpose) {
      return res.status(401).json({ message: "Invalid authentication token" });
    }
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }
    req.user = user;
    req.userId = user.id;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}
