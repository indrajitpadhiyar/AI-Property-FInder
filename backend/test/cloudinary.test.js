import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { signCloudinaryParams, uploadPropertyImage } from "../src/services/cloudinary.service.js";

test("signCloudinaryParams generates expected SHA-1 signature", () => {
  const sig = signCloudinaryParams({ timestamp: 1700000000, folder: "landhub/properties", format: "webp" }, "my-secret");
  const expected = createHash("sha1").update("folder=landhub/properties&format=webp&timestamp=1700000000my-secret").digest("hex");
  assert.equal(sig, expected);
});

test("uploadPropertyImage uploads data URI to Cloudinary and returns secure_url", async () => {
  const calls = [];
  const httpClient = {
    async post(url, body, config) {
      calls.push({ url, body, config });
      return { data: { secure_url: "https://res.cloudinary.com/demo/image/upload/v1/sample.jpg" } };
    },
  };

  const url = await uploadPropertyImage("data:image/jpeg;base64,abc123", {
    cloudName: "demo",
    apiKey: "12345",
    apiSecret: "secret",
    httpClient,
  });

  assert.equal(url, "https://res.cloudinary.com/demo/image/upload/v1/sample.jpg");
  assert.equal(calls[0].url, "https://api.cloudinary.com/v1_1/demo/image/upload");
  assert.equal(calls[0].body.api_key, "12345");
  assert.equal(calls[0].body.folder, "landhub/properties");
  assert.equal(calls[0].body.format, "webp");
  assert.ok(calls[0].body.signature);

  // Already-uploaded HTTPS URLs pass through without re-uploading
  const passthrough = await uploadPropertyImage("https://res.cloudinary.com/demo/image/upload/v1/existing.jpg", {
    cloudName: "demo",
    apiKey: "12345",
    apiSecret: "secret",
    httpClient,
  });
  assert.equal(passthrough, "https://res.cloudinary.com/demo/image/upload/v1/existing.jpg");
  assert.equal(calls.length, 1);
});
