import { Order } from "./order.model.js";
import { Batch } from "../batch/batch.model.js";
import { generateTranId } from "../../utils/tranId.js";
import { createHttpError } from "../../utils/apiResponse.js";
import { initSslCommerzSession } from "../payment/payment.service.js";

export async function createOrderAndInitiatePayment(buyer, payload) {
  const batch = await Batch.findById(payload.batchId).lean();
  if (!batch) throw createHttpError(404, "Batch not found", "BATCH_NOT_FOUND");
  if (batch.status !== "open") {
    throw createHttpError(400, "Batch is not open for pre-orders", "BATCH_NOT_OPEN");
  }
  if (new Date(batch.harvestDate).getTime() <= Date.now()) {
    throw createHttpError(400, "Harvest date has already passed", "HARVEST_PASSED");
  }
  if (payload.quantityKg < batch.minOrderKg) {
    throw createHttpError(
      400,
      `Minimum order quantity is ${batch.minOrderKg} kg`,
      "BELOW_MIN_ORDER"
    );
  }
  if (payload.quantityKg > batch.availableKg) {
    throw createHttpError(
      400,
      `Only ${batch.availableKg} kg available`,
      "INSUFFICIENT_INVENTORY"
    );
  }

  const totalAmount = payload.quantityKg * batch.pricePerKg + batch.deliveryCharge;
  const tranId = generateTranId("KSH");

  const order = await Order.create({
    batchId: batch._id,
    batchTitle: batch.title,
    cropName: batch.cropName,
    image: batch.image || "",
    harvestDate: batch.harvestDate,
    operatorEmail: batch.operatorEmail,
    farmName: batch.farmName || "",
    buyerName: payload.buyerName,
    buyerEmail: buyer.email,
    buyerPhone: payload.buyerPhone,
    deliveryAddress: payload.deliveryAddress,
    deliveryDistrict: payload.deliveryDistrict,
    quantityKg: payload.quantityKg,
    pricePerKg: batch.pricePerKg,
    deliveryCharge: batch.deliveryCharge,
    totalAmount,
    status: "pending",
    paymentStatus: "unpaid",
    tranId,
  });

  let gateway;
  try {
    gateway = await initSslCommerzSession(order);
  } catch (err) {
    // No unpaid orphan order is left behind when the gateway cannot be reached.
    await Order.findByIdAndDelete(order._id).catch(() => {});
    throw err;
  }

  return {
    order,
    gatewayPageUrl: gateway.GatewayPageURL,
  };
}

export async function listMyOrders(buyerEmail, statusFilter) {
  const filter = { buyerEmail: buyerEmail.toLowerCase() };
  if (statusFilter && statusFilter !== "all") {
    filter.status = statusFilter;
  }
  return Order.find(filter).sort({ createdAt: -1 }).lean();
}

export async function getOrderForBuyer(orderId, buyerEmail) {
  const order = await Order.findById(orderId).lean();
  if (!order) throw createHttpError(404, "Order not found", "ORDER_NOT_FOUND");
  if (order.buyerEmail !== buyerEmail.toLowerCase()) {
    throw createHttpError(403, "You can only view your own orders", "FORBIDDEN");
  }
  return order;
}
