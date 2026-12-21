import cors from "cors";
import express from "express";
import authRoutes from "./routes/authRoutes.js";
import blogRoutes from "./routes/blogRoutes.js";
import userRoutes from "./routes/userRoutes.js";

const app = express();

app.use(cors({ origin: process.env.FRONTEND_ORIGIN || true }));
app.use(express.json({ limit: "100kb" }));
app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/bloglist", blogRoutes);
app.get("/health", (_req, res) => res.json({ ok: true }));

export default app;
