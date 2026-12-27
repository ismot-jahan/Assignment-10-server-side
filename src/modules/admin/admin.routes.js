import { Router } from "express";
import { verifyToken } from "../../middlewares/verifyToken.js";
import { verifyAdmin } from "../../middlewares/verifyRole.js";
import {
  adminStats,
  adminUsers,
  verifyOperatorUser,
  adminBatches,
  adminPayments,
} from "./admin.controller.js";

const router = Router();

router.use(verifyToken, verifyAdmin);

router.get("/stats", adminStats);
router.get("/users", adminUsers);
router.patch("/users/:id/verify", verifyOperatorUser);
router.get("/batches", adminBatches);
router.get("/payments", adminPayments);

export default router;
