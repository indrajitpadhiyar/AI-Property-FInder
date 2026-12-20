import test from "node:test";
import assert from "node:assert/strict";
import { getRedisClient } from "../src/config/redis.js";
import { requirePhoneVerified } from "../src/middleware/phoneVerification.middleware.js";
import { createOtpService, OtpServiceError } from "../src/services/otp.service.js";
import { createMockSmsProvider } from "../src/services/sms/mock.provider.js";
import { SmsGatewayError } from "../src/services/sms/sms.error.js";
import { createTextBeeProvider } from "../src/services/sms/textbee.provider.js";
import { createWhatsAppProvider } from "../src/services/sms/whatsapp.provider.js";
import { validateIndianMobile } from "../src/utils/phone.js";

test("validateIndianMobile normalizes valid Indian numbers and rejects invalid ones", () => {
  assert.equal(validateIndianMobile("9876543210"), "+919876543210");
  assert.equal(validateIndianMobile("+91 98765-43210"), "+919876543210");
  assert.equal(validateIndianMobile("09876543210"), "+919876543210");
  assert.equal(validateIndianMobile("1234567890"), null);
  assert.equal(validateIndianMobile("+14155552671"), null);
  assert.equal(validateIndianMobile("not-a-number"), null);
});

test("mock SMS provider refuses to run in production", () => {
  assert.throws(() => createMockSmsProvider({ nodeEnv: "production" }), /cannot be enabled in production/i);
  const devMock = createMockSmsProvider({ nodeEnv: "development" });
  assert.equal(devMock.name, "mock");
});

test("TextBee provider sends SMS via Axios and maps gateway errors", async () => {
  const calls = [];
  const provider = createTextBeeProvider({
    apiKey: "tb-key",
    deviceId: "dev-123",
    httpClient: {
      async post(url, body, config) {
        calls.push({ url, body, config });
        return { data: { data: { _id: "msg-1" } } };
      },
    },
  });

  const res = await provider.sendSms({ to: "+919876543210", message: "Test" });
  assert.equal(res.provider, "textbee");
  assert.equal(res.messageId, "msg-1");
  assert.equal(calls[0].url, "/gateway/devices/dev-123/send-sms");
  assert.equal(calls[0].config.headers["x-api-key"], "tb-key");
  assert.deepEqual(calls[0].body, { recipients: ["+919876543210"], message: "Test" });

  const failingProvider = createTextBeeProvider({
    apiKey: "bad",
    deviceId: "dev-123",
    httpClient: {
      async post() {
        const err = new Error("Unauthorized");
        err.response = { status: 401 };
        throw err;
      },
    },
  });
  await assert.rejects(() => failingProvider.sendSms({ to: "+919876543210", message: "Test" }), SmsGatewayError);
});

test("WhatsApp provider sends text and template OTPs via Graph API and maps errors", async () => {
  const calls = [];
  const httpClient = {
    async post(url, body, config) {
      calls.push({ url, body, config });
      return { data: { messages: [{ id: "wamid.123" }] } };
    },
  };

  const textProvider = createWhatsAppProvider({
    accessToken: "wa-token",
    phoneNumberId: "1029384756",
    httpClient,
  });
  const textRes = await textProvider.sendSms({
    to: "+919876543210",
    otp: "654321",
    message: "Your code is 654321",
  });
  assert.equal(textRes.provider, "whatsapp");
  assert.equal(textRes.messageId, "wamid.123");
  assert.equal(calls[0].url, "/1029384756/messages");
  assert.equal(calls[0].config.headers.Authorization, "Bearer wa-token");
  assert.equal(calls[0].body.to, "919876543210");
  assert.equal(calls[0].body.type, "text");
  assert.equal(calls[0].body.text.body, "Your code is 654321");

  const templateProvider = createWhatsAppProvider({
    accessToken: "wa-token",
    phoneNumberId: "1029384756",
    templateName: "otp_verify",
    templateLang: "en",
    httpClient,
  });
  await templateProvider.sendSms({ to: "+919876543210", otp: "654321", message: "ignored" });
  assert.equal(calls[1].body.type, "template");
  assert.equal(calls[1].body.template.name, "otp_verify");
  assert.equal(calls[1].body.template.components[0].parameters[0].text, "654321");

  const unconfigured = createWhatsAppProvider({ accessToken: "wa-token", phoneNumberId: "" });
  await assert.rejects(() => unconfigured.sendSms({ to: "+919876543210", message: "x" }), SmsGatewayError);
});

test("OTP service enforces HMAC binding, cooldown, max attempts, single-use, and concurrency lock", async () => {
  const redis = getRedisClient();
  const sentMessages = [];
  const smsProvider = {
    name: "test-spy",
    async sendSms(payload) {
      sentMessages.push(payload);
      return { provider: "test-spy" };
    },
  };
  const otpService = createOtpService({
    redis,
    smsProvider,
    hmacSecret: "test-hmac-secret-at-least-32-chars",
    nodeEnv: "test",
  });

  const userId = "user-1";
  const phone = "+919876543210";

  // 1. Send OTP
  const sendRes = await otpService.sendOtp({ userId, phone });
  assert.equal(sendRes.expiresIn, 300);
  assert.equal(sendRes.cooldown, 60);
  assert.equal(sentMessages.length, 1);
  const otpMatch = sentMessages[0].message.match(/\b([0-9]{6})\b/);
  assert.ok(otpMatch, "SMS should contain a 6-digit OTP");
  const otp = otpMatch[1];

  // Stored value in Redis must be HMAC hash, never plaintext OTP
  const storedRaw = await redis.get(`otp:challenge:${userId}:${phone}`);
  assert.ok(storedRaw && !storedRaw.includes(otp));

  // 2. Cooldown blocks immediate resend
  await assert.rejects(
    () => otpService.sendOtp({ userId, phone }),
    (err) => err instanceof OtpServiceError && err.code === "RESEND_COOLDOWN" && err.statusCode === 429
  );

  // 3. Binding: wrong user or wrong phone fails
  await assert.rejects(
    () => otpService.verifyOtp({ userId: "other-user", phone, otp }),
    (err) => err instanceof OtpServiceError && err.code === "OTP_EXPIRED"
  );

  // 4. Concurrency lock blocks overlapping verification
  await redis.set(`otp:lock:${userId}:${phone}`, "1", "EX", 10, "NX");
  await assert.rejects(
    () => otpService.verifyOtp({ userId, phone, otp }),
    (err) => err instanceof OtpServiceError && err.code === "VERIFICATION_IN_PROGRESS" && err.statusCode === 409
  );
  await redis.del(`otp:lock:${userId}:${phone}`);

  // 5. Successful verification & single-use prevention
  const verified = await otpService.verifyOtp({ userId, phone, otp });
  assert.deepEqual(verified, { verified: true });
  await assert.rejects(
    () => otpService.verifyOtp({ userId, phone, otp }),
    (err) => err instanceof OtpServiceError && err.code === "OTP_EXPIRED"
  );
});

test("OTP service locks out after 5 invalid attempts and rolls back cooldown on SMS failure", async () => {
  const redis = getRedisClient();
  const smsProvider = {
    name: "test-spy-2",
    shouldFail: false,
    async sendSms() {
      if (this.shouldFail) {
        throw new SmsGatewayError("Down", { statusCode: 502 });
      }
      return { provider: "test-spy-2" };
    },
  };
  const otpService = createOtpService({
    redis,
    smsProvider,
    hmacSecret: "test-hmac-secret-at-least-32-chars",
    nodeEnv: "test",
  });

  const userId = "user-2";
  const phone = "+919876543211";

  // Rollback on gateway failure
  smsProvider.shouldFail = true;
  await assert.rejects(() => otpService.sendOtp({ userId, phone }), SmsGatewayError);
  assert.equal(await redis.ttl(`otp:cooldown:${userId}:${phone}`), -2);

  // Succeeds immediately after gateway recovers
  smsProvider.shouldFail = false;
  await otpService.sendOtp({ userId, phone });

  for (let i = 1; i <= 4; i++) {
    await assert.rejects(
      () => otpService.verifyOtp({ userId, phone, otp: "000000" }),
      (err) => err instanceof OtpServiceError && err.code === "INVALID_OTP"
    );
  }
  await assert.rejects(
    () => otpService.verifyOtp({ userId, phone, otp: "000000" }),
    (err) => err instanceof OtpServiceError && err.code === "MAX_ATTEMPTS_EXCEEDED" && err.statusCode === 429
  );
});

test("requirePhoneVerified middleware blocks unverified users and allows verified users", () => {
  let nextCalled = false;
  let statusResult = null;
  let jsonResult = null;

  const res = {
    status(code) {
      statusResult = code;
      return this;
    },
    json(body) {
      jsonResult = body;
      return this;
    },
  };

  requirePhoneVerified({ user: { isPhoneVerified: false } }, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(statusResult, 403);
  assert.equal(jsonResult.code, "PHONE_VERIFICATION_REQUIRED");

  requirePhoneVerified({ user: { isPhoneVerified: true } }, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});
