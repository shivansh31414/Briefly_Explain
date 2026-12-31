import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { requestIdMiddleware } from "./middleware/request-id.js";
import { errorHandler } from "./middleware/error-handler.js";
import { healthRouter } from "./routes/health.routes.js";
import { analysisRouter } from "./routes/analysis.routes.js";

export function createApp() {
  const app = express();

  app.use(requestIdMiddleware);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  const allowedOrigins = env.WEB_ORIGIN.split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin / curl / test clients with no Origin header
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type", "x-request-id"],
    })
  );

  app.use(express.json({ limit: "512kb" }));

  const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: env.NODE_ENV === "test" ? 1000 : 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: "RATE_LIMITED",
        message: "Too many requests. Please wait a moment and try again.",
      },
    },
  });
  app.use("/api", limiter);

  app.use("/api/health", healthRouter);
  app.use("/api/analysis", analysisRouter);

  app.use("/api/*", (req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: `Endpoint not found: ${req.method} ${req.originalUrl}`,
        requestId: req.requestId,
      },
    });
  });

  app.use(errorHandler);
  return app;
}
