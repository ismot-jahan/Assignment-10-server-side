import { createHttpError } from "./apiResponse.js";

export function createRateLimiter({ windowMs = 60_000, max = 20, message = "Too many requests" }) {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.user?.email || req.ip || "anonymous";
    const now = Date.now();

    // Bound memory: drop expired windows instead of growing forever.
    if (hits.size > 5000) {
      for (const [k, v] of hits) {
        if (now > v.resetAt) hits.delete(k);
      }
    }
    const record = hits.get(key);

    if (!record || now > record.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= max) {
      return next(createHttpError(429, message, "RATE_LIMIT_EXCEEDED"));
    }

    record.count += 1;
    next();
  };
}
