import { Router } from "express";
import { verifyToken } from "../../middlewares/verifyToken.js";
import { verifyUser } from "../../middlewares/verifyRole.js";
import { createRateLimiter } from "../../utils/rateLimiter.js";
import { postAssistant } from "./ai.controller.js";

const router = Router();
const aiLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 15,
  message: "Too many AI assistant requests. Please wait a minute.",
});

router.post("/assistant", verifyToken, verifyUser, aiLimiter, postAssistant);

export default router;
