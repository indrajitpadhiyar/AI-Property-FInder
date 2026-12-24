import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import jwt from "jsonwebtoken";
import { getRedisClient } from "../config/redis.js";
import User from "../model/user.model.js";
import {
  FRONTEND_URL,
  GOOGLE_AUTH_CLIENT_ID,
  GOOGLE_AUTH_CLIENT_SECRET,
  GOOGLE_CALLBACK_URL,
  JWT_SECRET,
} from "../env/env.js";
import { clearAuthCookie, setAuthCookie } from "../utils/cookies.js";

const deriveKey = promisify(scrypt);

export function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    avatar: user.avatar || "",
    authProvider: user.authProvider || "local",
    phone: user.phone || "",
    isPhoneVerified: Boolean(user.isPhoneVerified),
    phoneVerifiedAt: user.phoneVerifiedAt || null,
    e2eePublicKey: user.e2eePublicKey || "",
    idVerification: {
      idType: user.idVerification?.idType || "",
      idNumberLast4: user.idVerification?.idNumberLast4 || "",
      status: user.idVerification?.status || "unverified",
      submittedAt: user.idVerification?.submittedAt || null,
    },
  };
}

function signAppToken(userId) {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: "1h" });
}

function signCookieToken(userId) {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: "30d" });
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = await deriveKey(password, salt, 64);
  return `${salt}:${hash.toString("hex")}`;
}

async function verifyPassword(password, storedPassword) {
  const [salt, hash] = storedPassword?.split(":") ?? [];
  // Do the same expensive work for unknown emails or passwordless accounts.
  const key = await deriveKey(password, salt || randomBytes(16), 64);
  const expected = Buffer.from(hash ?? "", "hex");
  return Boolean(storedPassword) && expected.length === key.length && timingSafeEqual(key, expected);
}

async function createUniqueUsername(rawName, email) {
  const fallback = (email.split("@")[0] || "user").replace(/[^a-zA-Z0-9._-]/g, "");
  const base = (rawName || fallback || "user").trim().slice(0, 52) || "user";
  let candidate = base;
  for (let i = 0; i < 5; i++) {
    const existing = await User.exists({ username: candidate });
    if (!existing) return candidate;
    candidate = `${base.slice(0, 48)}_${randomBytes(3).toString("hex")}`;
  }
  return `user_${randomBytes(6).toString("hex")}`;
}

export async function register(req, res) {
  const { username, email, password } = req.body;
  const trimmedUsername = username.trim();

  const existingByEmail = await User.findOne({ email }).select("+password");
  if (existingByEmail) {
    if (existingByEmail.authProvider === "google" && !existingByEmail.password) {
      return res.status(409).json({
        message: "This email is already registered with Google. Click 'Continue with Google' to sign in.",
      });
    }
    return res.status(409).json({ message: "An account with this email already exists. Please sign in." });
  }

  const existingByUsername = await User.exists({ username: trimmedUsername });
  if (existingByUsername) {
    return res.status(409).json({ message: "This username is already taken. Please choose another one." });
  }

  const user = await User.create({
    username: trimmedUsername,
    email,
    password: await hashPassword(password),
    authProvider: "local",
  });
  const token = signAppToken(user.id);
  setAuthCookie(res, req, signCookieToken(user.id));
  res.status(201).json({ user: publicUser(user), token });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password");
  if (user && user.authProvider === "google" && !user.password) {
    return res.status(401).json({
      message: "This account uses Google Sign-In. Click 'Continue with Google' below.",
    });
  }
  const valid = await verifyPassword(password, user?.password);
  if (!user || !valid) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  const token = signAppToken(user.id);
  setAuthCookie(res, req, signCookieToken(user.id));
  res.json({ user: publicUser(user), token });
}

export function logout(req, res) {
  clearAuthCookie(res, req);
  res.json({ message: "Logged out" });
}

export function getMe(req, res) {
  const token = signAppToken(req.user.id);
  res.json({ user: publicUser(req.user), token });
}

export async function updateMe(req, res) {
  const { username } = req.body ?? {};
  if (typeof username !== "string" || !username.trim() || username.trim().length > 64) {
    return res.status(400).json({ message: "Username must be 1 to 64 characters" });
  }
  req.user.username = username.trim();
  await req.user.save();
  res.json({ user: publicUser(req.user) });
}

export async function saveE2EEKey(req, res) {
  const rawKey = req.body?.publicKey;
  if (typeof rawKey !== "string" || !rawKey.trim() || rawKey.length > 1024) {
    return res.status(400).json({ message: "Valid E2EE public key is required." });
  }
  try {
    const parsed = JSON.parse(rawKey);
    if (parsed?.kty !== "EC" || parsed?.crv !== "P-256" || !parsed?.x || !parsed?.y) {
      return res.status(400).json({ message: "Unsupported E2EE public key format." });
    }
    const clean = JSON.stringify({ kty: "EC", crv: "P-256", x: parsed.x, y: parsed.y, ext: true });
    req.user.e2eePublicKey = clean;
    await req.user.save();
    return res.json({ user: publicUser(req.user) });
  } catch {
    return res.status(400).json({ message: "Invalid E2EE public key JSON." });
  }
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body ?? {};
  if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 256) {
    return res.status(400).json({ message: "New password must be 8 to 256 characters" });
  }
  const user = await User.findById(req.userId).select("+password");
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  if (user.password) {
    if (typeof currentPassword !== "string" || !(await verifyPassword(currentPassword, user.password))) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }
  }
  user.password = await hashPassword(newPassword);
  await user.save();
  res.json({ message: "Password updated successfully" });
}

const allowedIdTypes = new Set(["aadhaar", "pan", "passport", "driving_license"]);

export async function submitIdVerification(req, res) {
  const { idType, idNumber } = req.body ?? {};
  if (typeof idType !== "string" || !allowedIdTypes.has(idType)) {
    return res.status(400).json({ message: "Select a valid ID type" });
  }
  const cleaned = typeof idNumber === "string" ? idNumber.trim().replace(/\s+/g, "") : "";
  if (!/^[a-zA-Z0-9-]{6,24}$/.test(cleaned)) {
    return res.status(400).json({ message: "Enter a valid ID number (6 to 24 characters)" });
  }
  req.user.idVerification = {
    idType,
    idNumberLast4: cleaned.slice(-4).toUpperCase(),
    status: "pending",
    submittedAt: new Date(),
  };
  await req.user.save();
  res.json({ user: publicUser(req.user), message: "ID submitted for verification." });
}

const oauthCodeFallback = new Map();

async function storeOAuthExchangeCode(userId) {
  const code = randomBytes(32).toString("hex");
  const key = `oauth:exchange:${code}`;
  try {
    const redis = getRedisClient();
    await redis.set(key, userId, "EX", 60);
    return code;
  } catch {
    oauthCodeFallback.set(code, { userId, expiresAt: Date.now() + 60_000 });
    return code;
  }
}

async function consumeOAuthExchangeCode(code) {
  const key = `oauth:exchange:${code}`;
  try {
    const redis = getRedisClient();
    const userId = await redis.get(key);
    await redis.del(key);
    if (userId) return userId;
  } catch {
    // Fall through to in-memory fallback when Redis is unavailable.
  }
  const entry = oauthCodeFallback.get(code);
  oauthCodeFallback.delete(code);
  if (!entry || Date.now() > entry.expiresAt) return null;
  return entry.userId;
}

export function googleAuth(req, res) {
  if (!GOOGLE_AUTH_CLIENT_ID || !GOOGLE_AUTH_CLIENT_SECRET) {
    return res.redirect(`${FRONTEND_URL}/?error=${encodeURIComponent("Google sign-in is not configured on the server.")}`);
  }
  const state = jwt.sign(
    { nonce: randomBytes(16).toString("hex"), purpose: "google-oauth" },
    JWT_SECRET,
    { expiresIn: "10m" }
  );
  const params = new URLSearchParams({
    client_id: GOOGLE_AUTH_CLIENT_ID,
    redirect_uri: GOOGLE_CALLBACK_URL,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}

export async function googleCallback(req, res) {
  const redirectError = (message) =>
    res.redirect(`${FRONTEND_URL}/?error=${encodeURIComponent(message)}`);

  if (!GOOGLE_AUTH_CLIENT_ID || !GOOGLE_AUTH_CLIENT_SECRET) {
    return redirectError("Google sign-in is not configured on the server.");
  }
  if (req.query.error) {
    return redirectError("Google sign-in was cancelled or denied.");
  }

  const { code, state } = req.query;
  if (typeof code !== "string" || typeof state !== "string") {
    return redirectError("Invalid Google callback parameters.");
  }

  try {
    const statePayload = jwt.verify(state, JWT_SECRET);
    if (statePayload.purpose !== "google-oauth") {
      return redirectError("Invalid Google authentication state.");
    }
  } catch {
    return redirectError("Google sign-in session expired. Please try again.");
  }

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: GOOGLE_AUTH_CLIENT_ID,
        client_secret: GOOGLE_AUTH_CLIENT_SECRET,
        redirect_uri: GOOGLE_CALLBACK_URL,
        grant_type: "authorization_code",
      }),
    });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenData.access_token) {
      return redirectError("Failed to exchange Google authorization code.");
    }

    const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileResponse.json();
    if (!profileResponse.ok || !profile.sub || !profile.email) {
      return redirectError("Could not retrieve Google account information.");
    }
    if (profile.email_verified === false) {
      return redirectError("Your Google email address is not verified.");
    }

    const normalizedEmail = profile.email.trim().toLowerCase();
    let user = await User.findOne({ $or: [{ googleId: profile.sub }, { email: normalizedEmail }] });

    if (user) {
      let dirty = false;
      if (!user.googleId) {
        user.googleId = profile.sub;
        dirty = true;
      }
      if (!user.avatar && profile.picture) {
        user.avatar = profile.picture;
        dirty = true;
      }
      if (dirty) await user.save();
    } else {
      const username = await createUniqueUsername(profile.name, normalizedEmail);
      user = await User.create({
        username,
        email: normalizedEmail,
        googleId: profile.sub,
        avatar: profile.picture || "",
        authProvider: "google",
      });
    }

    setAuthCookie(res, req, signCookieToken(user.id));

    const exchangeCode = await storeOAuthExchangeCode(user.id);
    return res.redirect(`${FRONTEND_URL}/?code=${encodeURIComponent(exchangeCode)}`);
  } catch (error) {
    console.error("Google OAuth callback error", error.name, error.message);
    return redirectError("Google sign-in failed. Please try again.");
  }
}

export async function exchangeGoogleCode(req, res) {
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  if (!/^[a-f0-9]{64}$/.test(code)) {
    return res.status(400).json({ message: "Invalid Google sign-in code." });
  }
  const userId = await consumeOAuthExchangeCode(code);

  if (!userId) {
    return res.status(401).json({ message: "Google sign-in code expired. Please try again." });
  }
  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({ message: "User not found." });
  }
  const token = signAppToken(user.id);
  setAuthCookie(res, req, signCookieToken(user.id));
  return res.json({ user: publicUser(user), token });
}
