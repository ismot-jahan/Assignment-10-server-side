import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { notFound } from "./middlewares/not-found.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { createHttpError } from "./utils/apiResponse.js";

import userRoutes from "./modules/user/user.routes.js";
import cropRoutes from "./modules/crop/crop.routes.js";
import batchRoutes from "./modules/batch/batch.routes.js";
import orderRoutes from "./modules/order/order.routes.js";
import paymentRoutes from "./modules/payment/payment.routes.js";
import operatorRoutes from "./modules/operator/operator.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";
import aiRoutes from "./modules/ai/ai.routes.js";

const app = express();
app.set("trust proxy", 1);

function mongooseReadyState() {
  const states = { 0: "disconnected", 1: "connected", 2: "connecting", 3: "disconnecting" };
  return states[mongoose.connection.readyState] || "unknown";
}

const allowedOrigins = [
  env.clientUrl,
  env.betterAuthUrl,
  "http://localhost:3000",
  "http://127.0.0.1:3000",
].filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(createHttpError(403, "CORS policy: origin not allowed", "CORS_FORBIDDEN"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Ensure DB connection is cached per serverless invocation
app.use(async (req, res, next) => {
  if (req.path === "/health") return next();
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    service: "KrishiHaat API",
    environment: env.nodeEnv,
    dbState: mongooseReadyState(),
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/users", userRoutes);
app.use("/api/crops", cropRoutes);
app.use("/api/batches", batchRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/operator", operatorRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/ai", aiRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
