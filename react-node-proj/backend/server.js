import "dotenv/config";
import connectDB from "./db.js";
import app from "./app.js";

const port = Number(process.env.PORT || 8080);
try {
  await connectDB();
  app.listen(port, () => console.log(`Server started on port ${port}`));
} catch (error) {
  console.error("Backend startup failed:", error.message);
  process.exitCode = 1;
}
