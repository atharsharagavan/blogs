import express from "express";
import mongoose from "mongoose";
import Blog from "../models/Blog.js";
import User from "../models/User.js";
import requireUser from "../auth/requireUser.js";

const router = express.Router();

router.put("/me", requireUser, async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const bio = typeof req.body?.bio === "string" ? req.body.bio.trim() : "";
  const avatar = typeof req.body?.avatar === "string" ? req.body.avatar.trim() : "";
  if (name.length < 2 || name.length > 80) return res.status(400).json({ error: "Name must be between 2 and 80 characters" });
  if (bio.length > 500) return res.status(400).json({ error: "Bio can’t exceed 500 characters" });
  if (avatar && (!/^https?:\/\//i.test(avatar) || avatar.length > 2048)) {
    return res.status(400).json({ error: "Profile picture must be a valid http or https URL" });
  }
  try {
    const user = await User.findByIdAndUpdate(req.user._id, { name, bio, avatar }, { new: true, runValidators: true })
      .select("_id name email bio avatar createdAt").lean();
    if (!user) return res.status(404).json({ error: "Account not found" });
    await Blog.updateMany({ authorId: user._id }, { $set: { author: user.name } });
    return res.json({ user: { id: String(user._id), name: user.name, email: user.email, bio: user.bio || "", avatar: user.avatar || "", joinedAt: user.createdAt } });
  } catch {
    return res.status(503).json({ error: "Could not update your profile" });
  }
});

router.get("/:id/stories", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid author ID" });
  try {
    const stories = await Blog.find({ authorId: req.params.id, status: "published" }).sort({ publishedAt: -1 }).lean();
    return res.json({ blogPost: stories });
  } catch {
    return res.status(503).json({ error: "Author stories are unavailable" });
  }
});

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
