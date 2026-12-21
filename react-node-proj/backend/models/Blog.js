import mongoose from "mongoose";

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    content: { type: String, required: true, maxlength: 100000 },
    author: { type: String, required: true, default: "Anonymous", trim: true },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    status: { type: String, enum: ["draft", "published"], default: "draft", index: true },
    publishedAt: { type: Date, default: null },
    date: { type: Date, default: Date.now },
    readTime: { type: String, default: "1 min" },
    tags: { type: [String], default: [] },
    cover: { type: String, default: "" },
  },
  { timestamps: true }
);

const Blog = mongoose.models.Blog || mongoose.model("Blog", blogSchema);
export default Blog;
