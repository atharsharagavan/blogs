import express from "express";
import mongoose from "mongoose";
import Blog from "../models/Blog.js";

const router = express.Router();

router.get("/", async (_req, res) => {
  try {
    const blogs = await Blog.find().sort({ date: -1 }).lean();
    return res.json({ blogPost: blogs });
  } catch {
    return res.status(503).json({ error: "Blog database is unavailable" });
  }
});

router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid blog ID" });
  }
  try {
    const blog = await Blog.findById(req.params.id).lean();
    if (!blog) return res.status(404).json({ error: "Blog not found" });
    return res.json(blog);
  } catch {
    return res.status(503).json({ error: "Blog database is unavailable" });
  }
});

export default router;
