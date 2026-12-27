import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import {
  handlePaymentSuccess,
  handlePaymentFail,
  handlePaymentCancel,
  initPaymentForOrder,
  listMyPayments,
} from "./payment.service.js";

export const initPayment = asyncHandler(async (req, res) => {
  const result = await initPaymentForOrder(req.user.email, req.body.orderId);
  return sendSuccess(res, 200, result);
});

export const paymentSuccess = asyncHandler(async (req, res) => {
  const payload = { ...req.query, ...req.body };
  const { redirectUrl } = await handlePaymentSuccess(payload);
  return res.redirect(302, redirectUrl);
});

export const paymentFail = asyncHandler(async (req, res) => {
  const payload = { ...req.query, ...req.body };
  const redirectUrl = await handlePaymentFail(payload);
  return res.redirect(302, redirectUrl);
});

export const paymentCancel = asyncHandler(async (req, res) => {
  const payload = { ...req.query, ...req.body };
  const redirectUrl = await handlePaymentCancel(payload);
  return res.redirect(302, redirectUrl);
});

export const paymentIpn = asyncHandler(async (req, res) => {
  const payload = { ...req.query, ...req.body };
  if (payload.status === "VALID" || payload.status === "VALIDATED") {
    await handlePaymentSuccess(payload);
  } else if (payload.status === "FAILED") {
    await handlePaymentFail(payload);
  } else if (payload.status === "CANCELLED") {
    await handlePaymentCancel(payload);
  }
  return res.status(200).json({ received: true });
});

export const getMyPayments = asyncHandler(async (req, res) => {
  const payments = await listMyPayments(req.user.email);
  return sendSuccess(res, 200, { payments });
});
