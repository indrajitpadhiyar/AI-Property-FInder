export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.code === 11000) {
    if (error.keyPattern?.email) {
      return res.status(409).json({ message: "An account with this email already exists. Please sign in." });
    }
    if (error.keyPattern?.username) {
      return res.status(409).json({ message: "This username is already taken. Please choose another one." });
    }
    return res.status(409).json({ message: "Username or email already registered" });
  }
  if (!error.isAxiosError && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ message: error.message || "Invalid request body" });
  }
  console.error("Request failed", error.name);
  res.status(500).json({ message: "Internal server error" });
}
