import { env } from "../../config/env.js";
import { createHttpError } from "../../utils/apiResponse.js";
import { withTransaction } from "../../utils/transaction.js";
import { Order } from "../order/order.model.js";
import { Batch } from "../batch/batch.model.js";
import { Payment } from "./payment.model.js";

function getGatewayBaseUrl() {
  return env.sslIsSandbox
    ? "https://sandbox.sslcommerz.com"
    : "https://securepay.sslcommerz.com";
}

export async function initSslCommerzSession(order) {
  if (!env.sslStoreId || !env.sslStorePassword) {
    throw createHttpError(500, "SSLCommerz credentials are not configured", "PAYMENT_CONFIG_ERROR");
  }

  const params = new URLSearchParams({
    store_id: env.sslStoreId,
    store_passwd: env.sslStorePassword,
    total_amount: String(order.totalAmount),
    currency: "BDT",
    tran_id: order.tranId,
    success_url: `${env.serverUrl}/api/payment/success`,
    fail_url: `${env.serverUrl}/api/payment/fail`,
    cancel_url: `${env.serverUrl}/api/payment/cancel`,
    ipn_url: `${env.serverUrl}/api/payment/ipn`,
    shipping_method: "Courier",
    product_name: order.batchTitle,
    product_category: order.cropName,
    product_profile: "general",
    cus_name: order.buyerName,
    cus_email: order.buyerEmail,
    cus_add1: order.deliveryAddress,
    cus_city: order.deliveryDistrict,
    cus_country: "Bangladesh",
    cus_phone: order.buyerPhone,
    ship_name: order.buyerName,
    ship_add1: order.deliveryAddress,
    ship_city: order.deliveryDistrict,
    ship_country: "Bangladesh",
  });

  let data;
  try {
    const response = await fetch(`${getGatewayBaseUrl()}/gwprocess/v4/api.php`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: AbortSignal.timeout(15000),
    });
    data = await response.json().catch(() => null);
  } catch {
    throw createHttpError(502, "Failed to initiate SSLCommerz payment", "SSL_INIT_FAILED");
  }
  if (!data?.GatewayPageURL) {
    throw createHttpError(502, "Failed to initiate SSLCommerz payment", "SSL_INIT_FAILED");
  }

  return data;
}

async function validateWithSslCommerz(valId) {
  if (!valId) return null;
  const url = new URL(`${getGatewayBaseUrl()}/validator/api/validationserverAPI.php`);
  url.searchParams.set("val_id", valId);
  url.searchParams.set("store_id", env.sslStoreId);
  url.searchParams.set("store_passwd", env.sslStorePassword);
  url.searchParams.set("format", "json");

  try {
    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function handlePaymentSuccess(callbackPayload) {
  const tranId = callbackPayload.tran_id;
  const valId = callbackPayload.val_id || "";

  if (!tranId) {
    return { redirectUrl: `${env.clientUrl}/payment/fail?reason=missing_tran_id` };
  }

  const order = await Order.findOne({ tranId });
  if (!order) {
    return { redirectUrl: `${env.clientUrl}/payment/fail?reason=order_not_found` };
  }

  // Idempotency guard: if already processed, redirect cleanly without re-decrementing inventory
  const existingPayment = await Payment.findOne({ tranId }).lean();
  if (existingPayment && existingPayment.status === "VALID") {
    const flag = order.paymentStatus === "refund_pending" ? "refund_pending=1" : "verified=1";
    return {
      redirectUrl: `${env.clientUrl}/payment/success?tranId=${encodeURIComponent(tranId)}&${flag}`,
    };
  }

  const validation = await validateWithSslCommerz(valId);
  const isValidStatus = validation && ["VALID", "VALIDATED"].includes(validation.status);
  // Compare in minor units (paisa) so float representation cannot cause a false mismatch.
  const amountMatches =
    validation &&
    Math.round(Number(validation.amount) * 100) === Math.round(Number(order.totalAmount) * 100);
  const currencyMatches = validation && validation.currency_type === "BDT";

  if (!isValidStatus || !amountMatches || !currencyMatches) {
    await recordFailedOrCancelledPayment(order, "FAILED", valId, callbackPayload.card_type || "");
    return {
      redirectUrl: `${env.clientUrl}/payment/fail?tranId=${encodeURIComponent(tranId)}&reason=validation_failed`,
    };
  }

  let refundPending = false;

  await withTransaction(async (session) => {
    refundPending = false;
    // Atomic conditional update to prevent overselling
    const updatedBatch = await Batch.findOneAndUpdate(
      {
        _id: order.batchId,
        status: "open",
        availableKg: { $gte: order.quantityKg },
      },
      {
        $inc: { availableKg: -order.quantityKg },
      },
      { new: true, ...(session ? { session } : {}) }
    );

    // $set (not $setOnInsert): a prior FAILED/CANCELLED record for this tranId
    // (e.g. fail callback arrived first) must be upgraded to VALID.
    await Payment.findOneAndUpdate(
      { tranId },
      {
        $set: {
          orderId: order._id,
          batchId: order.batchId,
          tranId,
          valId,
          amount: order.totalAmount,
          currency: "BDT",
          status: "VALID",
          cardType: validation.card_type || callbackPayload.card_type || "",
          buyerEmail: order.buyerEmail,
          operatorEmail: order.operatorEmail,
          cropName: order.cropName,
        },
      },
      { upsert: true, ...(session ? { session } : {}) }
    );

    if (updatedBatch) {
      order.status = "confirmed";
      order.paymentStatus = "paid";
      await order.save(session ? { session } : undefined);
    } else {
      // Keep VALID payment record, mark order cancelled & refund_pending
      refundPending = true;
      order.status = "cancelled";
      order.paymentStatus = "refund_pending";
      await order.save(session ? { session } : undefined);
    }
  });

  const query = refundPending
    ? `tranId=${encodeURIComponent(tranId)}&refund_pending=1`
    : `tranId=${encodeURIComponent(tranId)}&verified=1`;

  return { redirectUrl: `${env.clientUrl}/payment/success?${query}` };
}

async function recordFailedOrCancelledPayment(order, status, valId = "", cardType = "") {
  // Never downgrade an already-VALIDATED payment (late fail/cancel callback or IPN).
  const existing = await Payment.findOne({ tranId: order.tranId }).lean();
  if (existing?.status === "VALID") return;

  await Payment.findOneAndUpdate(
    { tranId: order.tranId },
    {
      $set: {
        orderId: order._id,
        batchId: order.batchId,
        tranId: order.tranId,
        valId,
        amount: order.totalAmount,
        currency: "BDT",
        status,
        cardType,
        buyerEmail: order.buyerEmail,
        operatorEmail: order.operatorEmail,
        cropName: order.cropName,
      },
    },
    { upsert: true }
  );

  // Only an unpaid order is moved; paid / refund_pending orders keep their state.
  if (order.paymentStatus === "unpaid") {
    order.status = status === "CANCELLED" ? "cancelled" : "failed";
    await order.save();
  }
}

export async function handlePaymentFail(callbackPayload) {
  const tranId = callbackPayload.tran_id;
  if (!tranId) return `${env.clientUrl}/payment/fail`;
  const order = await Order.findOne({ tranId });
  if (order) {
    await recordFailedOrCancelledPayment(order, "FAILED", callbackPayload.val_id || "", callbackPayload.card_type || "");
  }
  return `${env.clientUrl}/payment/fail?tranId=${encodeURIComponent(tranId)}`;
}

export async function handlePaymentCancel(callbackPayload) {
  const tranId = callbackPayload.tran_id;
  if (!tranId) return `${env.clientUrl}/payment/cancel`;
  const order = await Order.findOne({ tranId });
  if (order) {
    await recordFailedOrCancelledPayment(order, "CANCELLED", callbackPayload.val_id || "", callbackPayload.card_type || "");
  }
  return `${env.clientUrl}/payment/cancel?tranId=${encodeURIComponent(tranId)}`;
}

export async function initPaymentForOrder(buyerEmail, orderId) {
  const order = await Order.findById(orderId).lean();
  if (!order) throw createHttpError(404, "Order not found", "ORDER_NOT_FOUND");
  if (order.buyerEmail !== buyerEmail.toLowerCase()) {
    throw createHttpError(403, "Forbidden", "FORBIDDEN");
  }
  if (order.paymentStatus === "paid") {
    throw createHttpError(400, "Order is already paid", "ALREADY_PAID");
  }
  const gateway = await initSslCommerzSession(order);
  const gatewayPageUrl = gateway.GatewayPageURL;
  return { gatewayPageUrl, paymentUrl: gatewayPageUrl, gatewayUrl: gatewayPageUrl };
}

export async function listMyPayments(buyerEmail) {
  return Payment.find({ buyerEmail: buyerEmail.toLowerCase() }).sort({ createdAt: -1 }).lean();
}
