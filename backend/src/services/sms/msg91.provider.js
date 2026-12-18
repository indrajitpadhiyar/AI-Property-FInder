import { SmsGatewayError } from "./sms.error.js";

export function createMsg91Provider({ authKey, templateId } = {}) {
  return {
    name: "msg91",
    async sendSms() {
      if (!authKey || !templateId) {
        throw new SmsGatewayError("MSG91 provider is not configured.", {
          statusCode: 503,
          code: "MSG91_NOT_CONFIGURED",
        });
      }
      throw new SmsGatewayError("MSG91 adapter is ready for API integration.", {
        statusCode: 501,
        code: "MSG91_NOT_IMPLEMENTED",
      });
    },
  };
}
