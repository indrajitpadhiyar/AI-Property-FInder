import { SmsGatewayError } from "./sms.error.js";

export function createMockSmsProvider({ nodeEnv = process.env.NODE_ENV || "development" } = {}) {
  if (nodeEnv === "production") {
    throw new Error("Mock SMS provider cannot be enabled in production.");
  }

  return {
    name: "mock",
    async sendSms({ to }) {
      if ((process.env.NODE_ENV || nodeEnv) === "production") {
        throw new SmsGatewayError("Mock SMS provider is disabled in production.", {
          statusCode: 500,
          code: "MOCK_DISABLED_IN_PROD",
        });
      }
      // Never log OTPs or message contents.
      return {
        provider: "mock",
        messageId: `mock_${Date.now()}`,
        to,
      };
    },
  };
}
