import { Router } from "express";
import { verifyToken } from "../../middlewares/verifyToken.js";
import { verifyOperatorVerified } from "../../middlewares/verifyRole.js";
import {
  getBatches,
  getBatch,
  postBatch,
  patchBatch,
  removeBatch,
  patchBatchStatus,
  getBatchOrders,
} from "./batch.controller.js";

const router = Router();

router.get("/", getBatches);
router.get("/:id", getBatch);
router.post("/", verifyToken, verifyOperatorVerified, postBatch);
router.patch("/:id", verifyToken, verifyOperatorVerified, patchBatch);
router.delete("/:id", verifyToken, verifyOperatorVerified, removeBatch);
router.patch("/:id/status", verifyToken, verifyOperatorVerified, patchBatchStatus);
router.get("/:id/orders", verifyToken, verifyOperatorVerified, getBatchOrders);

export default router;
