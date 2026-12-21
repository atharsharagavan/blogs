import cors from "cors";
import express from "express";
import { handleUpload } from "@vercel/blob/client";
import authRoutes from "./routes/authRoutes.js";
import blogRoutes from "./routes/blogRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import requireUser from "./auth/requireUser.js";

const app = express();

app.use(cors({ origin: process.env.FRONTEND_ORIGIN || true }));
app.use(express.json({ limit: "100kb" }));
app.use("/auth", authRoutes);
app.post("/upload/token", requireUser, async (req, res) => {
  try {
    const result = await handleUpload({
      request: req,
      body: req.body,
      onBeforeGenerateToken: async pathname => {
        const cleanPath = String(pathname || "").replace(/^\/+/, "");
        if (!/^(avatars|covers)\/[a-zA-Z0-9_.-]{1,120}$/.test(cleanPath) || cleanPath.includes("..")) {
          throw new Error("Unsupported image path");
        }
        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],
          maximumSizeInBytes: 5 * 1024 * 1024,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ userId: String(req.user._id) }),
        };
      },
    });
    return res.json(result);
  } catch (error) {
    return res.status(400).json({ error: error.message || "Could not authorize this upload" });
  }
});
app.use("/users", userRoutes);
app.use("/bloglist", blogRoutes);
app.get("/health", (_req, res) => res.json({ ok: true }));

export default app;
