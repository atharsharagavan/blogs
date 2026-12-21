import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import express from "express";
import User from "../models/User.js";
import requireUser from "../auth/requireUser.js";
import { clearSessionCookie, createSession, isSessionConfigured, sessionCookie } from "../auth/session.js";

const router = express.Router();
const scrypt = promisify(scryptCallback);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = await scrypt(password, salt, 64);
  return `scrypt:${salt}:${Buffer.from(hash).toString("hex")}`;
}
async function verifyPassword(password, stored) {
  const [scheme, salt, hex] = (stored || "").split(":");
  if (scheme !== "scrypt" || !salt || !/^[a-f0-9]{128}$/i.test(hex || "")) return false;
  const actual = Buffer.from(await scrypt(password, salt, 64));
  const expected = Buffer.from(hex, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
function publicUser(user) {
  return { id: String(user._id), name: user.name, email: user.email, bio: user.bio || "", avatar: user.avatar || "" };
}

router.post("/register", async (req, res) => {
  if (!isSessionConfigured()) return res.status(503).json({ error: "Account sign-in is not configured yet" });
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = req.body?.password;
  if (name.length < 2 || name.length > 80) return res.status(400).json({ error: "Name must be between 2 and 80 characters" });
  if (email.length > 254 || !emailPattern.test(email)) return res.status(400).json({ error: "Enter a valid email address" });
  if (typeof password !== "string" || password.length < 10 || password.length > 128) {
    return res.status(400).json({ error: "Password must be between 10 and 128 characters" });
  }
  try {
    const passwordHash = await hashPassword(password);
    const user = await User.create({ name, email, passwordHash });
    res.setHeader("Set-Cookie", sessionCookie(createSession(user._id)));
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error?.code === 11000) return res.status(409).json({ error: "An account with that email already exists" });
    console.error("Account registration failed:", error.message);
    return res.status(503).json({ error: "Account service is unavailable" });
  }
});

router.post("/login", async (req, res) => {
  if (!isSessionConfigured()) return res.status(503).json({ error: "Account sign-in is not configured yet" });
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = req.body?.password;
  if (!emailPattern.test(email) || typeof password !== "string" || password.length > 128) {
    return res.status(400).json({ error: "Enter your email and password" });
  }
  try {
    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ error: "Email or password is incorrect" });
    }
    res.setHeader("Set-Cookie", sessionCookie(createSession(user._id)));
    return res.json({ user: publicUser(user) });
  } catch (error) {
    console.error("Login failed:", error.message);
    return res.status(503).json({ error: "Account service is unavailable" });
  }
});

router.post("/logout", (_req, res) => {
  res.setHeader("Set-Cookie", clearSessionCookie());
  return res.json({ ok: true });
});

router.get("/me", requireUser, (req, res) => res.json({ user: publicUser(req.user) }));

export default router;
