import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import jwt from "jsonwebtoken";
import User from "../model/user.model.js";
import { JWT_SECRET } from "../env/env.js";

const deriveKey = promisify(scrypt);

function publicUser({ id, username, email }) {
  return { id, username, email };
}

export async function register(req, res) {
  const { username, email, password } = req.body;
  const salt = randomBytes(16).toString("hex");
  const hash = await deriveKey(password, salt, 64);
  const user = await User.create({
    username,
    email,
    password: `${salt}:${hash.toString("hex")}`,
  });
  res.status(201).json({ user: publicUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password");
  const [salt, hash] = user?.password.split(":") ?? [];
  // Do the same expensive work for unknown emails.
  const key = await deriveKey(password, salt || randomBytes(16), 64);
  const expected = Buffer.from(hash ?? "", "hex");
  if (!user || expected.length !== key.length || !timingSafeEqual(key, expected)) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  const token = jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: "1h" });
  res.json({ user: publicUser(user), token });
}
