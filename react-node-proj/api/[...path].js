import app from "../backend/app.js";
import connectDB from "../backend/db.js";

export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (error) {
    console.error("API database unavailable:", error.message);
    return res.status(503).json({ error: "Blog database is unavailable" });
  }

  const route = Array.isArray(req.query?.path)
    ? req.query.path.join("/")
    : req.query?.path || "";
  const queryIndex = req.url.indexOf("?");
  const query = queryIndex >= 0 ? req.url.slice(queryIndex) : "";
  req.url = `/${route}${query.replace(/([?&])path=[^&]*&?/, "$1").replace(/[?&]$/, "")}`;
  return app(req, res);
}
