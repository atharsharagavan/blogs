import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE_NAME = "blogs_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new Error("JWT_SECRET must be configured with at least 32 characters");
  return value;
}
function encode(value) {
  return Buffer.from(value).toString("base64url");
}
function signature(input) {
  return createHmac("sha256", secret()).update(input).digest("base64url");
}
export function createSession(userId) {
  const now = Math.floor(Date.now() / 1000);
  const payload = encode(JSON.stringify({ sub: String(userId), iat: now, exp: now + SESSION_SECONDS }));
  const input = `v1.${payload}`;
  return `${input}.${signature(input)}`;
}
export function readSession(token) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return null;
  try {
    const expected = Buffer.from(signature(`${parts[0]}.${parts[1]}`));
    const actual = Buffer.from(parts[2]);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (!payload.sub || !Number.isInteger(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return { userId: payload.sub };
  } catch {
    return null;
  }
}
export function sessionCookie(token, maxAge = SESSION_SECONDS) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`;
}
export function clearSessionCookie() {
  return sessionCookie("", 0);
}
export function sessionFromRequest(req) {
  const raw = req.headers.cookie || "";
  const pair = raw.split(";").map(item => item.trim()).find(item => item.startsWith(`${COOKIE_NAME}=`));
  return pair ? decodeURIComponent(pair.slice(COOKIE_NAME.length + 1)) : null;
}
