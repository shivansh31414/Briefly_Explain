import type { NextFunction, Request, Response } from "express";
import type { ApiErrorResponse } from "@briefready/shared";

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response<ApiErrorResponse>,
  _next: NextFunction
): void {
  const requestId = req.requestId;

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        requestId,
        ...(err.details ? { details: err.details } : {}),
      },
    });
    return;
  }

  // Handle Express JSON body-parser errors (e.g., payload too large, malformed JSON)
  if (typeof err === "object" && err !== null && "type" in err) {
    const bodyErr = err as { type?: string; status?: number };
    if (bodyErr.type === "entity.too.large") {
      res.status(413).json({
        success: false,
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "The request body exceeds the maximum allowed size.",
          requestId,
        },
      });
      return;
    }
    if (bodyErr.type === "entity.parse.failed") {
      res.status(400).json({
        success: false,
        error: {
          code: "INVALID_JSON",
          message: "The request body contains invalid JSON.",
          requestId,
        },
      });
      return;
    }
  }

  // Log only safe error metadata — never log raw client request text or secrets
  if (process.env.NODE_ENV !== "test") {
    console.error("[BriefReady API Error]", {
      requestId,
      name: err instanceof Error ? err.name : "UnknownError",
    });
  }

  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred while processing the request.",
      requestId,
    },
  });
}
