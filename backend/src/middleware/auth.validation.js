export function validateCredentials(req, res, next) {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ message: "Enter a valid email" });
  }
  if (typeof password !== "string" || !password.trim() || password.length > 256) {
    return res.status(400).json({ message: "Password is required and must be at most 256 characters" });
  }
  req.body.email = email.trim().toLowerCase();
  next();
}

export function validateUsername(req, res, next) {
  const { username, password } = req.body;
  if (typeof username !== "string" || !username.trim() || username.trim().length > 64) {
    return res.status(400).json({ message: "Username must be 1 to 64 characters" });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters" });
  }
  next();
}
