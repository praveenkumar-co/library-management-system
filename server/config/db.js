import mongoose from "mongoose";
import config from "./env.js";

/**
 * Caches Mongoose connection across serverless function invocations (Vercel).
 */
let cached = globalThis.__libraryMongooseCache;

if (!cached) {
  cached = globalThis.__libraryMongooseCache = { conn: null, promise: null };
}

export async function connectDB() {
  if (cached.conn) return cached.conn;

  if (!config.mongoUri) {
    throw new Error("MONGO_URI is not configured in environment variables.");
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(config.mongoUri, { bufferCommands: false })
      .then((instance) => instance);
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}
