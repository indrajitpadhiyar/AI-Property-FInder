# LANDHUB Mobile Number Verification (TextBee + Redis)

## 1. Environment Variables
Copy `backend/.env.example` values into `backend/.env` and set your TextBee credentials:

- `TEXTBEE_API_KEY` — Your TextBee API key from the TextBee dashboard.
- `TEXTBEE_DEVICE_ID` — The Android device ID registered in TextBee.
- `TEXTBEE_BASE_URL` — Defaults to `https://api.textbee.dev/api/v1` (or your self-hosted TextBee URL).
- `SMS_PROVIDER` — Set to `textbee` for real SMS delivery, or `mock` in local development (`NODE_ENV=development` only; `mock` throws an error in `production`).
- `REDIS_URL` — Redis connection string (required in `production`; in `development`, falls back to an in-memory store if omitted).
- `OTP_HMAC_SECRET` — Secret used for keyed HMAC-SHA256 OTP hashing (falls back to `JWT_SECRET` if unset).

## 2. API Endpoints
All `/api/phone-verification/*` endpoints require `Authorization: Bearer <token>`:

- `GET /api/phone-verification/status` — Returns `phone`, `isPhoneVerified`, `phoneVerifiedAt`, active OTP expiry, and resend cooldown.
- `POST /api/phone-verification/send` — Body `{ "phone": "+919876543210" }`. Validates Indian mobile numbers via `libphonenumber-js`, enforces 60s cooldown, stores HMAC in Redis (5-min TTL), and sends SMS via TextBee.
- `POST /api/phone-verification/resend` — Resends OTP respecting the 60s cooldown.
- `POST /api/phone-verification/verify` — Body `{ "phone": "+919876543210", "otp": "123456" }`. Enforces max 5 attempts, concurrency lock, single-use OTP deletion, and updates `phone`, `isPhoneVerified`, and `phoneVerifiedAt`.

## 3. Protected Actions
`requirePhoneVerified` middleware returns `403 PHONE_VERIFICATION_REQUIRED` on:
- `POST /api/properties`
- `POST /api/inquiries`
- `POST /api/chat/messages`
