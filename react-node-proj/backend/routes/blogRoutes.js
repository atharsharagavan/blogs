import express from "express";
import mongoose from "mongoose";
import Blog from "../models/Blog.js";
import Comment from "../models/Comment.js";
import Interaction from "../models/Interaction.js";
import requireUser from "../auth/requireUser.js";
import { readSession, sessionFromRequest } from "../auth/session.js";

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
function isValidId(id) {
  return mongoose.isValidObjectId(id);
}
async function publicStory(id) {
  return Blog.findOne({ _id: id, ...publicPost });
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

router.get("/bookmarks", requireUser, async (req, res) => {
  try {
    const saved = await Interaction.find({ userId: req.user._id, type: "bookmark" }).sort({ updatedAt: -1 }).select("postId").lean();
    const ids = saved.map(item => item.postId);
    const found = await Blog.find({ _id: { $in: ids }, ...publicPost }).lean();
    const byId = new Map(found.map(item => [String(item._id), item]));
    return res.json({ blogPost: ids.map(item => byId.get(String(item))).filter(Boolean) });
  } catch {
    return res.status(503).json({ error: "Could not load your bookmarks" });
  }
});

router.post("/", requireUser, async (req, res) => {
  const { value, error } = cleanPost(req.body);
  if (error) return res.status(400).json({ error });
  const status = req.body?.status || "draft";
  if (!validStatus(status)) return res.status(400).json({ error: "Choose draft or published status" });
  try {
    const blog = await Blog.create({ ...value, author: req.user.name, authorId: req.user._id, status, date: new Date(), publishedAt: status === "published" ? new Date() : null });
    return res.status(201).json(blog);
  } catch {
    return res.status(503).json({ error: "Could not save this story" });
  }
});

router.put("/:id", requireUser, async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: "Invalid story ID" });
  const { value, error } = cleanPost(req.body);
  if (error) return res.status(400).json({ error });
  const status = req.body?.status;
  if (!validStatus(status)) return res.status(400).json({ error: "Choose draft or published status" });
  try {
    const blog = await Blog.findOne({ _id: req.params.id, authorId: req.user._id });
    if (!blog) return res.status(404).json({ error: "Story not found in your writing" });
    Object.assign(blog, value, { status, publishedAt: status === "published" ? (blog.publishedAt || new Date()) : null });
    await blog.save();
    return res.json(blog);
  } catch {
    return res.status(503).json({ error: "Could not save this story" });
  }
});

router.delete("/:id", requireUser, async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: "Invalid story ID" });
  try {
    const blog = await Blog.findOneAndDelete({ _id: req.params.id, authorId: req.user._id });
    if (!blog) return res.status(404).json({ error: "Story not found in your writing" });
    await Promise.all([
      Comment.deleteMany({ postId: blog._id }),
      Interaction.deleteMany({ postId: blog._id }),
    ]);
    return res.json({ ok: true });
  } catch {
    return res.status(503).json({ error: "Could not delete this story" });
  }
});

router.get("/:id/engagement", async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: "Invalid story ID" });
  try {
    const blog = await publicStory(req.params.id);
    if (!blog) return res.status(404).json({ error: "Story not found" });
    const session = readSession(sessionFromRequest(req));
    const [likes, bookmarks, comments, mine] = await Promise.all([
      Interaction.countDocuments({ postId: blog._id, type: "like" }),
      Interaction.countDocuments({ postId: blog._id, type: "bookmark" }),
      Comment.countDocuments({ postId: blog._id }),
      session ? Interaction.find({ postId: blog._id, userId: session.userId }).select("type").lean() : [],
    ]);
    const types = new Set(mine.map(item => item.type));
    return res.json({ likes, bookmarks, comments, liked: types.has("like"), bookmarked: types.has("bookmark") });
  } catch {
    return res.status(503).json({ error: "Could not load story activity" });
  }
});

router.get("/:id/comments", async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: "Invalid story ID" });
  try {
    const blog = await publicStory(req.params.id);
    if (!blog) return res.status(404).json({ error: "Story not found" });
    const comments = await Comment.find({ postId: blog._id }).sort({ createdAt: 1 }).lean();
    return res.json({ comments: comments.map(item => ({ id: String(item._id), authorId: String(item.authorId), authorName: item.authorName, text: item.text, createdAt: item.createdAt })) });
  } catch {
    return res.status(503).json({ error: "Could not load comments" });
  }
});

router.post("/:id/comments", requireUser, async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: "Invalid story ID" });
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!text || text.length > 2000) return res.status(400).json({ error: "Comment must be between 1 and 2,000 characters" });
  try {
    const blog = await publicStory(req.params.id);
    if (!blog) return res.status(404).json({ error: "Story not found" });
    const comment = await Comment.create({ postId: blog._id, authorId: req.user._id, authorName: req.user.name, text });
    return res.status(201).json({ comment: { id: String(comment._id), authorId: String(comment.authorId), authorName: comment.authorName, text: comment.text, createdAt: comment.createdAt } });
  } catch {
    return res.status(503).json({ error: "Could not save your comment" });
  }
});

router.delete("/:id/comments/:commentId", requireUser, async (req, res) => {
  if (!isValidId(req.params.id) || !isValidId(req.params.commentId)) return res.status(400).json({ error: "Invalid comment ID" });
  try {
    const comment = await Comment.findOneAndDelete({ _id: req.params.commentId, postId: req.params.id, authorId: req.user._id });
    if (!comment) return res.status(404).json({ error: "Comment not found in your comments" });
    return res.json({ ok: true });
  } catch {
    return res.status(503).json({ error: "Could not delete this comment" });
  }
});

router.post("/:id/:kind", requireUser, async (req, res) => {
  const { id, kind } = req.params;
  if (!isValidId(id)) return res.status(400).json({ error: "Invalid story ID" });
  const type = kind === "like" ? "like" : kind === "bookmark" ? "bookmark" : null;
  if (!type) return res.status(404).json({ error: "Interaction not found" });
  try {
    const blog = await publicStory(id);
    if (!blog) return res.status(404).json({ error: "Story not found" });
    const existing = await Interaction.findOneAndDelete({ postId: blog._id, userId: req.user._id, type });
    if (existing) return res.json({ active: false });
    try {
      await Interaction.create({ postId: blog._id, userId: req.user._id, type });
    } catch (error) {
      if (error?.code !== 11000) throw error;
    }
    return res.json({ active: true });
  } catch {
    return res.status(503).json({ error: "Could not update story activity" });
  }
});

router.get("/:id", async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: "Invalid story ID" });
  try {
    const blog = await publicStory(req.params.id);
    if (!blog) return res.status(404).json({ error: "Story not found" });
    return res.json(blog);
  } catch {
    return res.status(503).json({ error: "Blog database is unavailable" });
  }
});

export default router;
