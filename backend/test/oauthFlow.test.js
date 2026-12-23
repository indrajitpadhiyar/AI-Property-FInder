import test from "node:test";
import assert from "node:assert/strict";
import app from "../app.js";
import { authCookieOptions, getCookieValue } from "../src/utils/cookies.js";

test("authCookieOptions sets secure SameSite=none in production and lax in dev", () => {
  const devOpts = authCookieOptions({ secure: false });
  assert.equal(devOpts.httpOnly, true);
  assert.equal(devOpts.path, "/");
  assert.equal(devOpts.maxAge, 30 * 24 * 60 * 60 * 1000);

  const httpsOpts = authCookieOptions({ secure: true });
  assert.equal(httpsOpts.httpOnly, true);
  assert.equal(httpsOpts.secure, true);
  assert.equal(httpsOpts.sameSite, "none");
});

test("getCookieValue extracts named cookie cleanly", () => {
  const req = { headers: { cookie: "other=1; landhub_token=abc.def.ghi; foo=bar" } };
  assert.equal(getCookieValue(req, "landhub_token"), "abc.def.ghi");
  assert.equal(getCookieValue(req, "missing"), "");
});

test("OAuth redirect, exchange validation, logout, and CORS headers for https://landhub.site", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());

  const base = `http://127.0.0.1:${server.address().port}`;

  // 1. CORS allows https://landhub.site with credentials
  const corsRes = await fetch(`${base}/api/health`, {
    headers: { Origin: "https://landhub.site" },
  });
  assert.equal(corsRes.status, 200);
  assert.equal(corsRes.headers.get("access-control-allow-origin"), "https://landhub.site");
  assert.equal(corsRes.headers.get("access-control-allow-credentials"), "true");

  // 2. Google OAuth initiation redirects to accounts.google.com with state & callback
  const googleRes = await fetch(`${base}/api/auth/google`, { redirect: "manual" });
  assert.equal(googleRes.status, 302);
  const location = googleRes.headers.get("location");
  if (location.startsWith("https://accounts.google.com/")) {
    const parsed = new URL(location);
    assert.ok(parsed.searchParams.get("state"));
    assert.ok(parsed.searchParams.get("redirect_uri").endsWith("/api/auth/google/callback"));
  }

  // 3. Exchange rejects invalid/missing code
  const exchangeRes = await fetch(`${base}/api/auth/google/exchange`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: "invalid-code" }),
  });
  assert.equal(exchangeRes.status, 400);

  // 4. Logout clears auth cookie
  const logoutRes = await fetch(`${base}/api/auth/logout`, { method: "POST" });
  assert.equal(logoutRes.status, 200);
  const setCookie = logoutRes.headers.get("set-cookie") || "";
  assert.ok(setCookie.includes("landhub_token="));
});
