import axios from "axios";
import { SmsGatewayError } from "./sms.error.js";

export function createTextBeeProvider({ apiKey, deviceId, baseUrl = "https://api.textbee.dev/api/v1", httpClient } = {}) {
  const client =
    httpClient ||
    axios.create({
      baseURL: baseUrl.replace(/\/$/, ""),
      timeout: 10000,
    });

  return {
    name: "textbee",
    async sendSms({ to, message }) {
      if (!apiKey || !deviceId) {
        throw new SmsGatewayError("SMS gateway is not configured on the server.", {
          statusCode: 503,
          code: "SMS_NOT_CONFIGURED",
        });
      }

      try {
        const response = await client.post(
          `/gateway/devices/${encodeURIComponent(deviceId)}/send-sms`,
          {
            recipients: [to],
            message,
          },
          {
            headers: {
              "x-api-key": apiKey,
              "Content-Type": "application/json",
            },
          }
        );

        return {
          provider: "textbee",
          messageId: response?.data?.data?._id || response?.data?.id || null,
        };
      } catch (error) {
        const status = error?.response?.status;
        const remoteMessage = error?.response?.data?.message || error?.response?.data?.error;
        console.error(
          "TextBee SMS error:",
          status ?? error?.code ?? "NO_RESPONSE",
          typeof remoteMessage === "string" ? remoteMessage : error?.message
        );
        if (status === 401 || status === 403) {
          throw new SmsGatewayError("SMS gateway authentication failed. Check TEXTBEE_API_KEY.", {
            statusCode: 503,
            code: "SMS_AUTH_FAILED",
          });
        }
        if (status === 404) {
          throw new SmsGatewayError("TextBee device not found. Check TEXTBEE_DEVICE_ID in backend/.env.", {
            statusCode: 503,
            code: "SMS_DEVICE_NOT_FOUND",
          });
        }
        if (status === 400) {
          throw new SmsGatewayError(
            typeof remoteMessage === "string" && remoteMessage
              ? `SMS gateway rejected request: ${remoteMessage}`
              : "SMS gateway rejected the request.",
            {
              statusCode: 502,
              code: "SMS_BAD_REQUEST",
            }
          );
        }
        if (status === 429) {
          throw new SmsGatewayError("SMS gateway rate limit reached. Please try again shortly.", {
            statusCode: 503,
            code: "SMS_RATE_LIMITED",
          });
        }
        throw new SmsGatewayError("SMS service is temporarily unavailable. Please try again later.", {
          statusCode: 502,
          code: "SMS_DELIVERY_FAILED",
        });
      }
    },
  };
}
