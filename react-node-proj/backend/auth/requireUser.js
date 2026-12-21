import User from "../models/User.js";
import { readSession, sessionFromRequest } from "./session.js";

export default async function requireUser(req, res, next) {
  const session = readSession(sessionFromRequest(req));
  if (!session) return res.status(401).json({ error: "Please log in to continue" });
  try {
    const user = await User.findById(session.userId).select("_id name email bio avatar").lean();
    if (!user) return res.status(401).json({ error: "Please log in to continue" });
    req.user = user;
    return next();
  } catch {
    return res.status(503).json({ error: "Account service is unavailable" });
  }
}
