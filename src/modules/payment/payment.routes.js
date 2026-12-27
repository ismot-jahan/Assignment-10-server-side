import { Router } from "express";
import { verifyToken } from "../../middlewares/verifyToken.js";
import { verifyUser } from "../../middlewares/verifyRole.js";
import {
  initPayment,
  paymentSuccess,
  paymentFail,
  paymentCancel,
  paymentIpn,
  getMyPayments,
} from "./payment.controller.js";

const router = Router();

router.post("/init", verifyToken, verifyUser, initPayment);
// SSLCommerz normally POSTs callbacks, but tolerate GET redirects as well.
router.post("/success", paymentSuccess);
router.get("/success", paymentSuccess);
router.post("/fail", paymentFail);
router.get("/fail", paymentFail);
router.post("/cancel", paymentCancel);
router.get("/cancel", paymentCancel);
router.post("/ipn", paymentIpn);
router.get("/ipn", paymentIpn);
router.get("/my", verifyToken, verifyUser, getMyPayments);

export default router;
