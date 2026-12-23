import cors from "cors";
import express from "express";
import { FRONTEND_URL, isProduction } from "./src/env/env.js";
import { errorHandler } from "./src/error/error.handler.js";
import authRoutes from "./src/routes/auth.routes.js";
import phoneVerificationRoutes from "./src/routes/phoneVerification.routes.js";
import propertyRoutes from "./src/routes/property.routes.js";
import supportRoutes from "./src/routes/support.routes.js";

const app = express();
app.set("trust proxy", 1);

export const allowedOrigins = new Set(
  [
    FRONTEND_URL,
    "https://landhub.site",
    "https://www.landhub.site",
    ...(process.env.CORS_ORIGINS || "").split(","),
  ]
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean)
);
if (!isProduction) {
  allowedOrigins.add("http://localhost:5173");
  allowedOrigins.add("http://127.0.0.1:5173");
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/phone-verification", phoneVerificationRoutes);
app.use("/api/support", supportRoutes);
app.use("/api", propertyRoutes);
app.use(errorHandler);

export default app;
