export function requirePhoneVerified(req, res, next) {
  if (!req.user?.isPhoneVerified) {
    return res.status(403).json({
      message: "Mobile number verification is required before performing this action.",
      code: "PHONE_VERIFICATION_REQUIRED",
    });
  }
  return next();
}
