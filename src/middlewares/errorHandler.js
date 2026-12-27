import { ZodError } from "zod";
import { env } from "../config/env.js";

export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      code: "VALIDATION_ERROR",
      message: "Validation failed",
      errors: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      code: "DUPLICATE_KEY",
      message: "A record with this unique value already exists",
    });
  }

  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      code: "VALIDATION_ERROR",
      message: "Validation failed",
      errors: Object.values(err.errors || {}).map((e) => ({ path: e.path, message: e.message })),
    });
  }

  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({
      success: false,
      code: "INVALID_JSON",
      message: "Request body is not valid JSON",
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      code: "INVALID_ID",
      message: "Invalid resource identifier",
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode >= 500 && env.isProd
      ? "Internal server error"
      : err.message || "Unexpected error";

  return res.status(statusCode).json({
    success: false,
    code: err.code || "SERVER_ERROR",
    message,
  });
}
