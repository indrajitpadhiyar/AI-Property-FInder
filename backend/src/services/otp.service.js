import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { NODE_ENV, OTP_HMAC_SECRET } from "../env/env.js";

export const OTP_TTL_SECONDS = 300; // 5 minutes
export const RESEND_COOLDOWN_SECONDS = 60;
export const MAX_VERIFY_ATTEMPTS = 5;
const LOCK_TTL_SECONDS = 10;

export class OtpServiceError extends Error {
  constructor(message, { statusCode = 400, code = "OTP_ERROR", details = {} } = {}) {
    super(message);
    this.name = "OtpServiceError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function hashOtpChallenge({ userId, phone, otp, secret = OTP_HMAC_SECRET }) {
  if (!secret || secret.length < 16) {
    throw new Error("OTP_HMAC_SECRET (or JWT_SECRET) must be configured with at least 16 characters.");
  }
  return createHmac("sha256", secret)
    .update(`${userId}:${phone}:${otp}`)
    .digest("hex");
}

function constantTimeHexEqual(aHex, bHex) {
  const a = Buffer.from(aHex, "hex");
  const b = Buffer.from(bHex, "hex");
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

function keysFor(userId, phone) {
  const scope = `${userId}:${phone}`;
  return {
    challenge: `otp:challenge:${scope}`,
    cooldown: `otp:cooldown:${scope}`,
    lock: `otp:lock:${scope}`,
  };
}

export function createOtpService({
  redis,
  smsProvider,
  hmacSecret = OTP_HMAC_SECRET,
  nodeEnv = NODE_ENV,
} = {}) {
  async function getChallengeStatus({ userId, phone }) {
    const keys = keysFor(userId, phone);
    const [rawChallenge, cooldownRemaining, expiresIn] = await Promise.all([
      redis.get(keys.challenge),
      redis.ttl(keys.cooldown),
      redis.ttl(keys.challenge),
    ]);
    const challenge = rawChallenge ? JSON.parse(rawChallenge) : null;
    return {
      hasActiveChallenge: Boolean(challenge),
      attemptsUsed: challenge?.attempts ?? 0,
      maxAttempts: MAX_VERIFY_ATTEMPTS,
      cooldownRemaining: cooldownRemaining > 0 ? cooldownRemaining : 0,
      expiresIn: expiresIn > 0 ? expiresIn : 0,
    };
  }

  async function sendOtp({ userId, phone }) {
    const keys = keysFor(userId, phone);
    const cooldownTtl = await redis.ttl(keys.cooldown);
    if (cooldownTtl > 0) {
      throw new OtpServiceError(`Please wait ${cooldownTtl}s before requesting a new code.`, {
        statusCode: 429,
        code: "RESEND_COOLDOWN",
        details: { retryAfter: cooldownTtl },
      });
    }

    const otp = String(randomInt(100000, 1000000));
    const hash = hashOtpChallenge({ userId, phone, otp, secret: hmacSecret });
    const record = JSON.stringify({
      hash,
      attempts: 0,
      createdAt: Date.now(),
    });

    await redis.set(keys.challenge, record, "EX", OTP_TTL_SECONDS);
    await redis.set(keys.cooldown, "1", "EX", RESEND_COOLDOWN_SECONDS);

    try {
      await smsProvider.sendSms({
        to: phone,
        otp,
        message: `Your LANDHUB verification code is ${otp}. It expires in 5 minutes. Do not share this code.`,
      });
    } catch (error) {
      // Roll back so gateway downtime does not lock the user into a 60s cooldown.
      await redis.del(keys.challenge, keys.cooldown);
      throw error;
    }

    const result = {
      expiresIn: OTP_TTL_SECONDS,
      cooldown: RESEND_COOLDOWN_SECONDS,
      provider: smsProvider.name,
    };

    // Only expose mock code in non-production when explicitly using the mock provider.
    if (nodeEnv !== "production" && smsProvider.name === "mock") {
      result.mockCode = otp;
    }

    return result;
  }

  async function verifyOtp({ userId, phone, otp }) {
    const keys = keysFor(userId, phone);
    const locked = await redis.set(keys.lock, "1", "EX", LOCK_TTL_SECONDS, "NX");
    if (!locked) {
      throw new OtpServiceError("Verification is already in progress. Please wait.", {
        statusCode: 409,
        code: "VERIFICATION_IN_PROGRESS",
      });
    }

    try {
      const raw = await redis.get(keys.challenge);
      if (!raw) {
        throw new OtpServiceError("Verification code expired or not found. Request a new code.", {
          statusCode: 400,
          code: "OTP_EXPIRED",
        });
      }

      const record = JSON.parse(raw);
      const nextAttempts = (record.attempts ?? 0) + 1;

      if (nextAttempts > MAX_VERIFY_ATTEMPTS) {
        await redis.del(keys.challenge);
        throw new OtpServiceError("Maximum verification attempts exceeded. Request a new code.", {
          statusCode: 429,
          code: "MAX_ATTEMPTS_EXCEEDED",
        });
      }

      const candidateHash = hashOtpChallenge({ userId, phone, otp, secret: hmacSecret });
      const isMatch = constantTimeHexEqual(candidateHash, record.hash);

      if (!isMatch) {
        const remainingAttempts = MAX_VERIFY_ATTEMPTS - nextAttempts;
        if (remainingAttempts <= 0) {
          await redis.del(keys.challenge);
          throw new OtpServiceError("Maximum verification attempts exceeded. Request a new code.", {
            statusCode: 429,
            code: "MAX_ATTEMPTS_EXCEEDED",
          });
        }
        const remainingTtl = await redis.ttl(keys.challenge);
        await redis.set(
          keys.challenge,
          JSON.stringify({ ...record, attempts: nextAttempts }),
          "EX",
          remainingTtl > 0 ? remainingTtl : OTP_TTL_SECONDS
        );
        throw new OtpServiceError(
          `Invalid verification code. ${remainingAttempts} attempt${remainingAttempts === 1 ? "" : "s"} remaining.`,
          {
            statusCode: 400,
            code: "INVALID_OTP",
            details: { remainingAttempts },
          }
        );
      }

      // Prevent OTP reuse immediately.
      await redis.del(keys.challenge, keys.cooldown);
      return { verified: true };
    } finally {
      await redis.del(keys.lock);
    }
  }

  return {
    getChallengeStatus,
    sendOtp,
    verifyOtp,
  };
}
