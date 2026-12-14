import mongoose from "mongoose";
import { MONGO_URI } from "../env/env.js";

export function connectDB() {
  return mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
}
