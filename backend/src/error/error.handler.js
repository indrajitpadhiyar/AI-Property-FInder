export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.code === 11000) {
    return res.status(409).json({ message: "Username or email already registered" });
  }
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ message: "Invalid request body" });
  }
  console.error("Request failed", error.name);
  res.status(500).json({ message: "Internal server error" });
}
