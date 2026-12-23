import { createHash } from "node:crypto";
import axios from "axios";
import { CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, CLOUDINARY_NAME } from "../env/env.js";

export function isCloudinaryConfigured({
  cloudName = CLOUDINARY_NAME,
  apiKey = CLOUDINARY_API_KEY,
  apiSecret = CLOUDINARY_API_SECRET,
} = {}) {
  return Boolean(cloudName && apiKey && apiSecret);
}

export function signCloudinaryParams(params, apiSecret = CLOUDINARY_API_SECRET) {
  const serialized = Object.keys(params)
    .sort()
    .filter((key) => params[key] !== undefined && params[key] !== "")
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(`${serialized}${apiSecret}`).digest("hex");
}

export async function uploadPropertyImage(
  imageData,
  {
    folder = "landhub/properties",
    cloudName = CLOUDINARY_NAME,
    apiKey = CLOUDINARY_API_KEY,
    apiSecret = CLOUDINARY_API_SECRET,
    httpClient = axios,
  } = {}
) {
  if (typeof imageData !== "string" || !imageData.trim()) {
    throw new Error("Image data is required.");
  }
  const trimmed = imageData.trim();
  if (trimmed.startsWith("https://")) {
    return trimmed;
  }
  if (!trimmed.startsWith("data:image/")) {
    throw new Error("Only image uploads are supported.");
  }
  if (!isCloudinaryConfigured({ cloudName, apiKey, apiSecret })) {
    return trimmed;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const format = "webp";
  const signature = signCloudinaryParams({ folder, format, timestamp }, apiSecret);
  const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;

  const response = await httpClient.post(
    url,
    {
      file: trimmed,
      api_key: apiKey,
      timestamp,
      folder,
      format,
      signature,
    },
    {
      headers: { "Content-Type": "application/json" },
      timeout: 20000,
    }
  );

  if (!response?.data?.secure_url) {
    throw new Error("Cloudinary did not return an image URL.");
  }
  return response.data.secure_url;
}
