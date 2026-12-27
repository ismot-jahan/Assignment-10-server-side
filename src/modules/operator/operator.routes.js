import { Router } from "express";
import { verifyToken } from "../../middlewares/verifyToken.js";
import { verifyOperator } from "../../middlewares/verifyRole.js";
import { myBatches, myStats } from "./operator.controller.js";

const router = Router();

router.get("/my-batches", verifyToken, verifyOperator, myBatches);
router.get("/stats", verifyToken, verifyOperator, myStats);

export default router;
