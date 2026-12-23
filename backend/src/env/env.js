import dotenv from "dotenv";
dotenv.config();

export const NODE_ENV = process.env.NODE_ENV || "development";
export const isProduction = NODE_ENV === "production";
export const port = process.env.PORT || 3000;
export const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || "mongodb://localhost:27017/mydatabase";
export const JWT_SECRET = process.env.JWT_SECRET;
export const GOOGLE_AUTH_CLIENT_ID = process.env.GOOGLE_AUTH_CLIENT_ID;
export const GOOGLE_AUTH_CLIENT_SECRET = process.env.GOOGLE_AUTH_CLIENT_SECRET;

export const FRONTEND_URL = (
  process.env.FRONTEND_URL || (isProduction ? "https://landhub.site" : "http://localhost:5173")
).replace(/\/$/, "");

export const BACKEND_URL = (
  process.env.BACKEND_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  (isProduction ? "https://ai-property-finderbackend.onrender.com" : `http://localhost:${port}`)
).replace(/\/$/, "");

export const GOOGLE_CALLBACK_URL =
  process.env.GOOGLE_CALLBACK_URL || `${BACKEND_URL}/api/auth/google/callback`;

export const REDIS_URL = process.env.REDIS_URL || process.env.REDIS_DB_URI || "";
export const OTP_HMAC_SECRET = process.env.OTP_HMAC_SECRET || process.env.JWT_SECRET || "";

export const SMS_PROVIDER = (process.env.SMS_PROVIDER || "textbee").toLowerCase();
export const TEXTBEE_API_KEY = process.env.TEXTBEE_API_KEY || "";
export const TEXTBEE_DEVICE_ID = process.env.TEXTBEE_DEVICE_ID || "";
export const TEXTBEE_BASE_URL = (process.env.TEXTBEE_BASE_URL || "https://api.textbee.dev/api/v1").replace(/\/$/, "");

export const MSG91_AUTH_KEY = process.env.MSG91_AUTH_KEY || "";
export const MSG91_TEMPLATE_ID = process.env.MSG91_TEMPLATE_ID || "";

export const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN || "";
export const WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || "";
export const WHATSAPP_API_VERSION = process.env.WHATSAPP_API_VERSION || "v22.0";
export const WHATSAPP_TEMPLATE_NAME = process.env.WHATSAPP_TEMPLATE_NAME || "";
export const WHATSAPP_TEMPLATE_LANG = process.env.WHATSAPP_TEMPLATE_LANG || "en_US";

export const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID || "";
export const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || "";
export const TWILIO_FROM_NUMBER = process.env.TWILIO_FROM_NUMBER || "";

export const CLOUDINARY_NAME = process.env.CLOUDINARY_NAME || process.env.CLOUDINARY_CLOUD_NAME || "";
export const CLOUDINARY_API_KEY = process.env.CLOUDINARY_APIK_EY || process.env.CLOUDINARY_API_KEY || "";
export const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || "";
