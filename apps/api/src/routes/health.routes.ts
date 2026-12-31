import { Router } from "express";
import { env, isMockMode } from "../config/env.js";

export const healthRouter = Router();

healthRouter.get("/", (req, res) => {
  const mock = isMockMode(env);
  res.json({
    success: true,
    data: {
      status: "ok",
      service: "briefready-api",
      mode: mock ? "mock" : "live",
      model: mock ? "deterministic-mock" : env.GEMINI_MODEL,
      timestamp: new Date().toISOString(),
    },
    meta: {
      requestId: req.requestId,
      mode: mock ? "mock" : "live",
    },
  });
});
