import { SmsGatewayError } from "./sms.error.js";

export function createTwilioProvider({ accountSid, authToken, fromNumber } = {}) {
  return {
    name: "twilio",
    async sendSms() {
      if (!accountSid || !authToken || !fromNumber) {
        throw new SmsGatewayError("Twilio provider is not configured.", {
          statusCode: 503,
          code: "TWILIO_NOT_CONFIGURED",
        });
      }
      throw new SmsGatewayError("Twilio adapter is ready for API integration.", {
        statusCode: 501,
        code: "TWILIO_NOT_IMPLEMENTED",
      });
    },
  };
}
