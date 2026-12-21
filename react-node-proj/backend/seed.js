import connectDB from "./db.js";
import Blog from "./models/Blog.js";

const sampleBlogs = [
  {
    title: "Wings Of Fire",
    description: "An inspiring autobiography of Dr. A.P.J. Abdul Kalam that motivates youth.",
    content: "Wings of Fire follows Dr. Kalam's journey from Rameswaram to aerospace science and public service. It speaks to hard work, curiosity, and persistence.",
    author: "Dr. A.P.J. Abdul Kalam",
    status: "published",
    publishedAt: new Date(),
    readTime: "8 min",
    tags: ["Inspiration", "Biography", "Motivation"],
    cover: "https://images.unsplash.com/photo-1507842217343-583f7270bfba?auto=format&fit=crop&w=1350&q=80",
  },
  {
    title: "Power of Consistency",
    description: "Small efforts repeated daily can lead to meaningful progress.",
    content: "Consistency turns small actions into lasting habits. Progress is built by returning to the work, even when motivation changes.",
    author: "Blog Hub",
    status: "published",
    publishedAt: new Date(),
    readTime: "4 min",
    tags: ["Self-improvement", "Productivity"],
    cover: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1350&q=80",
  },
  {
    title: "Learning Through Failure",
    description: "Every setback can offer useful lessons.",
    content: "Failure can reveal what needs to change. Reflection and careful iteration help turn setbacks into better decisions.",
    author: "Blog Hub",
    status: "published",
    publishedAt: new Date(),
    readTime: "5 min",
    tags: ["Learning", "Resilience"],
    cover: "https://images.unsplash.com/photo-1516321318423-f06f70991c94?auto=format&fit=crop&w=1350&q=80",
  },
];

try {
  await connectDB();
  const existing = await Blog.countDocuments();
  if (existing === 0) {
    const inserted = await Blog.insertMany(sampleBlogs);
    console.log(`Seeded ${inserted.length} sample blogs`);
  } else {
    console.log(`Keeping existing data (${existing} blogs)`);
  }
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await import("mongoose").then(({ default: mongoose }) => mongoose.disconnect()).catch(() => {});
}
