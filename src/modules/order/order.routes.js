import { Router } from "express";
import { verifyToken } from "../../middlewares/verifyToken.js";
import { verifyUser } from "../../middlewares/verifyRole.js";
import { postOrder, getMyOrders, getOrder } from "./order.controller.js";

const router = Router();

router.post("/", verifyToken, verifyUser, postOrder);
router.get("/my", verifyToken, verifyUser, getMyOrders);
router.get("/:id", verifyToken, verifyUser, getOrder);

export default router;
