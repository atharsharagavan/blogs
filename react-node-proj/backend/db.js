import mongoose from "mongoose";

let connectionPromise;

export default async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not configured");
  if (!connectionPromise || mongoose.connection.readyState === 0) {
    connectionPromise = mongoose.connect(process.env.MONGO_URI, {
      dbName: "blogs",
      serverSelectionTimeoutMS: 10000,
    }).catch(error => {
      connectionPromise = undefined;
      throw error;
    });
  }
  const connection = await connectionPromise;
  console.log("MongoDB connected");
  return connection;
}
