import { Router } from "express";
import { verifyToken } from "../../middlewares/verifyToken.js";
import { verifyAdmin } from "../../middlewares/verifyRole.js";
import { getCrops, getCrop, postCrop, patchCrop, removeCrop } from "./crop.controller.js";

const router = Router();

router.get("/", getCrops);
router.get("/:id", getCrop);
router.post("/", verifyToken, verifyAdmin, postCrop);
router.patch("/:id", verifyToken, verifyAdmin, patchCrop);
router.delete("/:id", verifyToken, verifyAdmin, removeCrop);

export default router;
