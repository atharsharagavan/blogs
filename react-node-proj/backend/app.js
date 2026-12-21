import cors from "cors";
import express from "express";
import authRoutes from "./routes/authRoutes.js";
import { handleUpload } from "@vercel/blob/client";
import blogRoutes from "./routes/blogRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import requireUser from "./auth/requireUser.js";

const app = express();

app.use(cors({ origin: process.env.FRONTEND_ORIGIN || true }));
app.use(express.json({ limit: "100kb" }));
app.use("/auth", authRoutes);
app.post("/upload/token", requireUser, async (req, res) => {\n  try {\n    const result = await handleUpload({\n      request: req,\n      body: req.body,\n      onBeforeGenerateToken: async pathname => {\n        const cleanPath = String(pathname || "").replace(/^\\\\/+/, "");\n        if (!/^(avatars|covers)\\/[a-zA-Z0-9_.-]{1,120}$/.test(cleanPath) || cleanPath.includes("..")) {\n          throw new Error("Unsupported image path");\n        }\n        return {\n          allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],\n          maximumSizeInBytes: 5 * 1024 * 1024,\n          addRandomSuffix: true,\n          tokenPayload: JSON.stringify({ userId: String(req.user._id) }),\n        };\n      },\n    });\n    return res.json(result);\n  } catch (error) {\n    return res.status(400).json({ error: error.message || "Could not authorize this upload" });\n  }\n});
app.use("/users", userRoutes);
app.use("/bloglist", blogRoutes);
app.get("/health", (_req, res) => res.json({ ok: true }));

export default app;
