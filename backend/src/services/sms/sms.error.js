export class SmsGatewayError extends Error {
  constructor(message, { statusCode = 502, code = "SMS_GATEWAY_ERROR" } = {}) {
    super(message);
    this.name = "SmsGatewayError";
    this.statusCode = statusCode;
    this.code = code;
  }
}
