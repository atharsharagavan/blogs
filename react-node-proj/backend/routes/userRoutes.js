import express from "express";
import mongoose from "mongoose";
import User from "../models/User.js";

const router = express.Router();

router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid author ID" });
  try {
    const user = await User.findById(req.params.id).select("_id name bio avatar createdAt").lean();
    if (!user) return res.status(404).json({ error: "Author not found" });
    return res.json({ user: { id: String(user._id), name: user.name, bio: user.bio || "", avatar: user.avatar || "", joinedAt: user.createdAt } });
  } catch {
    return res.status(503).json({ error: "Account service is unavailable" });
  }
});

export default router;
