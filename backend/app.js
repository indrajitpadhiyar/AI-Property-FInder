import express from "express";
import authRoutes from "./src/routes/auth.routes.js";
import { errorHandler } from "./src/error/error.handler.js";

const app = express();
app.use(express.json({ limit: "16kb" }));
app.use("/api/auth", authRoutes);
app.use(errorHandler);

export default app;
