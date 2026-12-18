import { getRedisClient } from "../config/redis.js";
import { OtpServiceError, createOtpService } from "../services/otp.service.js";
import { createSmsProvider } from "../services/sms/index.js";
import { SmsGatewayError } from "../services/sms/sms.error.js";
import { validateIndianMobile } from "../utils/phone.js";
import { publicUser } from "./auth.controller.js";

function getOtpService() {
  return createOtpService({
    redis: getRedisClient(),
    smsProvider: createSmsProvider(),
  });
}

function handleVerificationError(error, res, next) {
  if (error instanceof OtpServiceError) {
    return res.status(error.statusCode).json({
      message: error.message,
      code: error.code,
      ...error.details,
    });
  }
  if (error instanceof SmsGatewayError) {
    return res.status(error.statusCode).json({
      message: error.message,
      code: error.code,
    });
  }
  return next(error);
}

async function handleSendOrResend(req, res, next) {
  const rawPhone = req.body?.phone ?? req.user?.phone;
  const phone = validateIndianMobile(rawPhone);
  if (!phone) {
    return res.status(400).json({
      message: "Enter a valid Indian mobile number (e.g. +91 9876543210).",
      code: "INVALID_PHONE",
    });
  }

  if (req.user.isPhoneVerified && req.user.phone === phone) {
    return res.status(400).json({
      message: "This mobile number is already verified.",
      code: "ALREADY_VERIFIED",
    });
  }

  // Reset verification whenever the mobile number changes.
  if (req.user.phone !== phone) {
    req.user.phone = phone;
    req.user.isPhoneVerified = false;
    req.user.phoneVerifiedAt = null;
    await req.user.save();
  }

  try {
    const otpService = getOtpService();
    const result = await otpService.sendOtp({ userId: req.userId, phone });
    return res.json({
      message: "Verification code sent.",
      phone,
      ...result,
    });
  } catch (error) {
    return handleVerificationError(error, res, next);
  }
}

export function sendPhoneOtp(req, res, next) {
  return handleSendOrResend(req, res, next);
}

export function resendPhoneOtp(req, res, next) {
  return handleSendOrResend(req, res, next);
}

export async function verifyPhoneOtp(req, res, next) {
  const rawPhone = req.body?.phone ?? req.user?.phone;
  const phone = validateIndianMobile(rawPhone);
  const otp = typeof req.body?.otp === "string" ? req.body.otp.trim() : "";

  if (!phone) {
    return res.status(400).json({
      message: "Enter a valid Indian mobile number.",
      code: "INVALID_PHONE",
    });
  }
  if (!/^[0-9]{6}$/.test(otp)) {
    return res.status(400).json({
      message: "Enter a valid 6-digit verification code.",
      code: "INVALID_OTP_FORMAT",
    });
  }

  try {
    const otpService = getOtpService();
    await otpService.verifyOtp({ userId: req.userId, phone, otp });

    req.user.phone = phone;
    req.user.isPhoneVerified = true;
    req.user.phoneVerifiedAt = new Date();
    await req.user.save();

    return res.json({
      message: "Mobile number verified successfully.",
      user: publicUser(req.user),
    });
  } catch (error) {
    return handleVerificationError(error, res, next);
  }
}

export async function getPhoneVerificationStatus(req, res, next) {
  try {
    const requestedPhone = validateIndianMobile(req.query?.phone ?? req.user?.phone);
    const challenge = requestedPhone
      ? await getOtpService().getChallengeStatus({ userId: req.userId, phone: requestedPhone })
      : {
          hasActiveChallenge: false,
          attemptsUsed: 0,
          maxAttempts: 5,
          cooldownRemaining: 0,
          expiresIn: 0,
        };

    return res.json({
      phone: req.user.phone || "",
      isPhoneVerified: Boolean(req.user.isPhoneVerified),
      phoneVerifiedAt: req.user.phoneVerifiedAt || null,
      ...challenge,
    });
  } catch (error) {
    return next(error);
  }
}
