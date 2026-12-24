import test from "node:test";
import assert from "node:assert/strict";

// Ensure Web Crypto API + localStorage shim exist in Node test env
if (!globalThis.window) {
  const store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
    },
  };
}

const { encryptForPartner, decryptFromPartner, isE2EEPayload } = await import(
  "../../frontend/src/lib/e2ee.js"
);

test("ECDH P-256 + AES-256-GCM encrypts messages so database ciphertext hides plaintext", async () => {
  const buyerPair = await globalThis.crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveKey"]
  );
  const sellerPair = await globalThis.crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveKey"]
  );

  const buyerPubJson = JSON.stringify(await globalThis.crypto.subtle.exportKey("jwk", buyerPair.publicKey));
  const sellerPubJson = JSON.stringify(await globalThis.crypto.subtle.exportKey("jwk", sellerPair.publicKey));

  const secretMessage = "Meet at 5 PM near Zadeshwar Road, offer 1.45 Cr";
  const cipherText = await encryptForPartner(secretMessage, buyerPair.privateKey, sellerPubJson);

  assert.equal(isE2EEPayload(cipherText), true);
  assert.equal(cipherText.includes("Zadeshwar"), false);
  assert.equal(cipherText.includes("1.45"), false);

  // Seller decrypts buyer's message
  const sellerDecrypted = await decryptFromPartner(cipherText, sellerPair.privateKey, buyerPubJson);
  assert.equal(sellerDecrypted, secretMessage);

  // Buyer decrypts their own sent message
  const buyerDecrypted = await decryptFromPartner(cipherText, buyerPair.privateKey, sellerPubJson);
  assert.equal(buyerDecrypted, secretMessage);

  // Attacker / third-party keypair cannot decrypt
  const attackerPair = await globalThis.crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveKey"]
  );
  const attackerResult = await decryptFromPartner(cipherText, attackerPair.privateKey, buyerPubJson);
  assert.equal(attackerResult, "🔒 Encrypted message");
});

test("Server-side AES-256-GCM fallback encrypts any non-E2EE message before MongoDB storage", async () => {
  const { encryptChatAtRest, decryptChatAtRest } = await import("../src/utils/chatCrypto.js");
  const plain = "Hello, is this 3 BHK available?";
  const stored = encryptChatAtRest(plain);
  assert.equal(stored.startsWith("enc:v1:"), true);
  assert.equal(stored.includes("3 BHK"), false);
  assert.equal(decryptChatAtRest(stored), plain);
  // Already-E2EE payloads are left untouched
  const e2ee = "e2ee:v1:abc:def";
  assert.equal(encryptChatAtRest(e2ee), e2ee);
});
