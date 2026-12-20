import {
  MSG91_AUTH_KEY,
  MSG91_TEMPLATE_ID,
  NODE_ENV,
  SMS_PROVIDER,
  TEXTBEE_API_KEY,
  TEXTBEE_BASE_URL,
  TEXTBEE_DEVICE_ID,
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_FROM_NUMBER,
  WHATSAPP_ACCESS_TOKEN,
  WHATSAPP_API_VERSION,
  WHATSAPP_PHONE_NUMBER_ID,
  WHATSAPP_TEMPLATE_LANG,
  WHATSAPP_TEMPLATE_NAME,
} from "../../env/env.js";
import { createMockSmsProvider } from "./mock.provider.js";
import { createMsg91Provider } from "./msg91.provider.js";
import { createTextBeeProvider } from "./textbee.provider.js";
import { createTwilioProvider } from "./twilio.provider.js";
import { createWhatsAppProvider } from "./whatsapp.provider.js";

export function createSmsProvider(providerName = SMS_PROVIDER) {
  switch (providerName) {
    case "textbee":
      return createTextBeeProvider({
        apiKey: TEXTBEE_API_KEY,
        deviceId: TEXTBEE_DEVICE_ID,
        baseUrl: TEXTBEE_BASE_URL,
      });
    case "whatsapp":
      return createWhatsAppProvider({
        accessToken: WHATSAPP_ACCESS_TOKEN,
        phoneNumberId: WHATSAPP_PHONE_NUMBER_ID,
        apiVersion: WHATSAPP_API_VERSION,
        templateName: WHATSAPP_TEMPLATE_NAME,
        templateLang: WHATSAPP_TEMPLATE_LANG,
      });
    case "mock":
      return createMockSmsProvider({ nodeEnv: NODE_ENV });
    case "msg91":
      return createMsg91Provider({
        authKey: MSG91_AUTH_KEY,
        templateId: MSG91_TEMPLATE_ID,
      });
    case "twilio":
      return createTwilioProvider({
        accountSid: TWILIO_ACCOUNT_SID,
        authToken: TWILIO_AUTH_TOKEN,
        fromNumber: TWILIO_FROM_NUMBER,
      });
    default:
      throw new Error(`Unsupported SMS provider: ${providerName}`);
  }
}
