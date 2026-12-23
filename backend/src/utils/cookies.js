import { isProduction } from "../env/env.js";

export const AUTH_COOKIE_NAME = "landhub_token";

export const AUTH_COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function authCookieOptions(req) {
  const secure = isProduction || Boolean(req?.secure);
  return {
    httpOnly: true,
    secure,
    sameSite: secure ? "none" : "lax",
    path: "/",
    maxAge: AUTH_COOKIE_MAX_AGE_MS,
  };
}

export function setAuthCookie(res, req, token) {
  res.cookie(AUTH_COOKIE_NAME, token, authCookieOptions(req));
}

export function clearAuthCookie(res, req) {
  const { maxAge: _maxAge, ...options } = authCookieOptions(req);
  res.clearCookie(AUTH_COOKIE_NAME, options);
}

export function getCookieValue(req, name) {
  const rawCookie = req.headers?.cookie;
  if (!rawCookie || typeof rawCookie !== "string") return "";
  for (const part of rawCookie.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return "";
}
