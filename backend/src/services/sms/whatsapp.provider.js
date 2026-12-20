import axios from "axios";
import { SmsGatewayError } from "./sms.error.js";

export function createWhatsAppProvider({
  accessToken,
  phoneNumberId,
  apiVersion = "v22.0",
  templateName = "",
  templateLang = "en_US",
  httpClient,
} = {}) {
  const client =
    httpClient ||
    axios.create({
      baseURL: `https://graph.facebook.com/${apiVersion}`,
      timeout: 10000,
    });

  return {
    name: "whatsapp",
    async sendSms({ to, message, otp }) {
      const cleanPhoneNumberId = String(phoneNumberId || "").replace(/[^0-9a-zA-Z_-]/g, "");
      if (!accessToken || !cleanPhoneNumberId) {
        throw new SmsGatewayError(
          "WhatsApp API is not fully configured. Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in backend/.env.",
          {
            statusCode: 503,
            code: "WHATSAPP_NOT_CONFIGURED",
          }
        );
      }

      // Meta WhatsApp Cloud API expects country code + number without leading '+'.
      const recipient = String(to).replace(/^\+/, "");
      const payload = templateName
        ? {
            messaging_product: "whatsapp",
            to: recipient,
            type: "template",
            template: {
              name: templateName,
              language: { code: templateLang },
              components: otp
                ? [
                    {
                      type: "body",
                      parameters: [{ type: "text", text: String(otp) }],
                    },
                  ]
                : [],
            },
          }
        : {
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: recipient,
            type: "text",
            text: {
              preview_url: false,
              body: message,
            },
          };

      try {
        const response = await client.post(
          `/${encodeURIComponent(cleanPhoneNumberId)}/messages`,
          payload,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
          }
        );

        return {
          provider: "whatsapp",
          messageId: response?.data?.messages?.[0]?.id || null,
        };
      } catch (error) {
        const status = error?.response?.status;
        const graphError = error?.response?.data?.error;
        console.error(
          "WhatsApp API error:",
          status ?? error?.code ?? "NO_RESPONSE",
          graphError?.message || error?.message
        );

        if (status === 401 || status === 403 || graphError?.code === 190) {
          throw new SmsGatewayError("WhatsApp access token is invalid or expired. Update WHATSAPP_ACCESS_TOKEN.", {
            statusCode: 503,
            code: "WHATSAPP_AUTH_FAILED",
          });
        }
        if (status === 400 || status === 404) {
          throw new SmsGatewayError(
            graphError?.message
              ? `WhatsApp API rejected request: ${graphError.message}`
              : "WhatsApp API rejected the request. Check WHATSAPP_PHONE_NUMBER_ID and template settings.",
            {
              statusCode: 502,
              code: "WHATSAPP_BAD_REQUEST",
            }
          );
        }
        if (status === 429) {
          throw new SmsGatewayError("WhatsApp API rate limit reached. Please try again shortly.", {
            statusCode: 503,
            code: "WHATSAPP_RATE_LIMITED",
          });
        }
        throw new SmsGatewayError("WhatsApp service is temporarily unavailable. Please try again later.", {
          statusCode: 502,
          code: "WHATSAPP_DELIVERY_FAILED",
        });
      }
    },
  };
}
