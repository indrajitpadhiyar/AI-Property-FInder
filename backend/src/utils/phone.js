import { parsePhoneNumberFromString } from "libphonenumber-js";

/**
 * Validates and normalizes an Indian mobile number to E.164 (+91XXXXXXXXXX).
 */
export function validateIndianMobile(rawPhone) {
  if (typeof rawPhone !== "string") return null;
  const trimmed = rawPhone.trim();
  if (!trimmed) return null;

  const parsed = parsePhoneNumberFromString(trimmed, "IN");
  if (!parsed || !parsed.isValid() || parsed.country !== "IN") {
    return null;
  }
  const type = parsed.getType();
  if (type && type !== "MOBILE" && type !== "FIXED_LINE_OR_MOBILE") {
    return null;
  }
  // Indian mobile numbers are 10 digits starting with 6, 7, 8, or 9.
  if (!/^\+91[6-9][0-9]{9}$/.test(parsed.number)) {
    return null;
  }
  return parsed.number;
}
