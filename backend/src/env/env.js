import dotenv from "dotenv";
dotenv.config();


export const port = process.env.PORT || 3000;
export const MONGO_URI = process.env.MONGODB_URI || process.env.MONGO_URI || "mongodb://localhost:27017/mydatabase";
export const JWT_SECRET = process.env.JWT_SECRET;
