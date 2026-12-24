import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { JWT_SECRET } from "../env/env.js";

const ENC_PREFIX = "enc:v1:";

function getKey() {
  const secret = process.env.CHAT_ENCRYPTION_KEY || JWT_SECRET || "landhub-dev-fallback-key";
  return createHash("sha256").update(secret).digest();
}

export function encryptChatAtRest(text) {
  if (typeof text !== "string" || !text) return text;
  if (text.startsWith("e2ee:v1:") || text.startsWith(ENC_PREFIX)) return text;

  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getKey(), iv);
  const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptChatAtRest(text) {
  if (typeof text !== "string" || !text.startsWith(ENC_PREFIX)) return text;
  try {
    const parts = text.slice(ENC_PREFIX.length).split(":");
    if (parts.length !== 3) return text;
    const [ivB64, tagB64, ctB64] = parts;
    const iv = Buffer.from(ivB64, "base64");
    const tag = Buffer.from(tagB64, "base64");
    const ct = Buffer.from(ctB64, "base64");
    const decipher = createDecipheriv("aes-256-gcm", getKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
  } catch {
    return "🔒 Encrypted message";
  }
}
