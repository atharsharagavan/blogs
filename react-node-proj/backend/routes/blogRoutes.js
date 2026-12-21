import express from "express";
import mongoose from "mongoose";
import Blog from "../models/Blog.js";
import requireUser from "../auth/requireUser.js";

const router = express.Router();
const publicPost = { $or: [{ status: "published" }, { status: { $exists: false } }] };

function cleanPost(body = {}) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const content = typeof body.content === "string" ? body.content.trim() : "";
  const cover = typeof body.cover === "string" ? body.cover.trim() : "";
  const tags = Array.isArray(body.tags)
    ? [...new Set(body.tags.filter(tag => typeof tag === "string").map(tag => tag.trim().replace(/^#/, "").slice(0, 32)).filter(Boolean))].slice(0, 10)
    : [];
  if (title.length < 3 || title.length > 180) return { error: "Title must be between 3 and 180 characters" };
  if (description.length > 500) return { error: "Description can’t exceed 500 characters" };
  if (content.length < 1 || content.length > 100000) return { error: "Story content must be between 1 and 100,000 characters" };
  if (cover && (!/^https?:\/\//i.test(cover) || cover.length > 2048)) return { error: "Cover image must be a valid http or https URL" };
  const readMinutes = Math.max(1, Math.ceil(content.split(/\s+/).filter(Boolean).length / 220));
  return { value: { title, description: description || title, content, cover, tags, readTime: `${readMinutes} min` } };
}
function validStatus(status) {
  return status === "draft" || status === "published";
}

router.get("/", async (_req, res) => {
  try {
    const blogs = await Blog.find(publicPost).sort({ publishedAt: -1, date: -1 }).lean();
    return res.json({ blogPost: blogs });
  } catch {
    return res.status(503).json({ error: "Blog database is unavailable" });
  }
});

router.get("/mine", requireUser, async (req, res) => {
  try {
    const blogs = await Blog.find({ authorId: req.user._id }).sort({ updatedAt: -1 }).lean();
    return res.json({ blogPost: blogs });
  } catch {
    return res.status(503).json({ error: "Blog database is unavailable" });
  }
});

router.post("/", requireUser, async (req, res) => {
  const { value, error } = cleanPost(req.body);
  if (error) return res.status(400).json({ error });
  const status = req.body?.status || "draft";
  if (!validStatus(status)) return res.status(400).json({ error: "Choose draft or published status" });
  try {
    const blog = await Blog.create({
      ...value,
      author: req.user.name,
      authorId: req.user._id,
      status,
      date: new Date(),
      publishedAt: status === "published" ? new Date() : null,
    });
    return res.status(201).json(blog);
  } catch {
    return res.status(503).json({ error: "Could not save this story" });
  }
});

router.put("/:id", requireUser, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid story ID" });
  const { value, error } = cleanPost(req.body);
  if (error) return res.status(400).json({ error });
  const status = req.body?.status;
  if (!validStatus(status)) return res.status(400).json({ error: "Choose draft or published status" });
  try {
    const blog = await Blog.findOne({ _id: req.params.id, authorId: req.user._id });
    if (!blog) return res.status(404).json({ error: "Story not found in your writing" });
    Object.assign(blog, value, {
      status,
      publishedAt: status === "published" ? (blog.publishedAt || new Date()) : null,
    });
    await blog.save();
    return res.json(blog);
  } catch {
    return res.status(503).json({ error: "Could not save this story" });
  }
});

router.delete("/:id", requireUser, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid story ID" });
  try {
    const blog = await Blog.findOneAndDelete({ _id: req.params.id, authorId: req.user._id });
    if (!blog) return res.status(404).json({ error: "Story not found in your writing" });
    return res.json({ ok: true });
  } catch {
    return res.status(503).json({ error: "Could not delete this story" });
  }
});

router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "Invalid story ID" });
  try {
    const blog = await Blog.findOne({ _id: req.params.id, ...publicPost }).lean();
    if (!blog) return res.status(404).json({ error: "Story not found" });
    return res.json(blog);
  } catch {
    return res.status(503).json({ error: "Blog database is unavailable" });
  }
});

export default router;
