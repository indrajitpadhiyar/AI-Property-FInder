import cors from "cors";
import express from "express";
import { FRONTEND_URL } from "./src/env/env.js";
import { errorHandler } from "./src/error/error.handler.js";
import authRoutes from "./src/routes/auth.routes.js";
import phoneVerificationRoutes from "./src/routes/phoneVerification.routes.js";
import propertyRoutes from "./src/routes/property.routes.js";
import supportRoutes from "./src/routes/support.routes.js";

const app = express();
app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: "16kb" }));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/phone-verification", phoneVerificationRoutes);
app.use("/api/support", supportRoutes);
app.use("/api", propertyRoutes);
app.use(errorHandler);

export default app;
