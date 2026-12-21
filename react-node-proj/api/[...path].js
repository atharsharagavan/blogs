import app from "../backend/app.js";
import connectDB from "../backend/db.js";

export default async function handler(req, res) {
  const route = Array.isArray(req.query?.path)
    ? req.query.path.join("/")
    : req.query?.path || "";
  const pathOnly = String(route).split("?")[0];

  if (pathOnly === "health") {
    return res.status(200).json({
      ok: true,
      databaseConfigured: Boolean(process.env.MONGO_URI),
    });
  }

  try {
    await connectDB();
  } catch (error) {
    console.error("API database unavailable:", error.message);
    return res.status(503).json({ error: "Blog database is unavailable" });
  }

  const queryIndex = req.url.indexOf("?");
  const query = queryIndex >= 0 ? req.url.slice(queryIndex) : "";
  req.url = `/${route}${query.replace(/([?&])path=[^&]*&?/, "$1").replace(/[?&]$/, "")}`;
  return app(req, res);
}
