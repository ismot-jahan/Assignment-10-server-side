import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import { createOrderSchema } from "./order.validation.js";
import {
  createOrderAndInitiatePayment,
  listMyOrders,
  getOrderForBuyer,
} from "./order.service.js";

export const postOrder = asyncHandler(async (req, res) => {
  const parsed = createOrderSchema.parse(req.body);
  const result = await createOrderAndInitiatePayment(req.user, parsed);
  return sendSuccess(res, 201, result, "Order created; redirect to payment gateway");
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await listMyOrders(req.user.email, req.query.status);
  return sendSuccess(res, 200, { orders });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await getOrderForBuyer(req.params.id, req.user.email);
  return sendSuccess(res, 200, { order });
});
