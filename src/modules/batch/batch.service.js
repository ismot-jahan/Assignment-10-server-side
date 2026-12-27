import { Batch } from "./batch.model.js";
import { Crop } from "../crop/crop.model.js";
import { Order } from "../order/order.model.js";
import { createHttpError } from "../../utils/apiResponse.js";
import { withTransaction } from "../../utils/transaction.js";

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listBatches(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 9));
  const skip = (page - 1) * limit;

  const filter = {};

  if (query.search && String(query.search).trim()) {
    const safe = escapeRegex(String(query.search).trim());
    filter.$or = [
      { title: { $regex: safe, $options: "i" } },
      { cropName: { $regex: safe, $options: "i" } },
    ];
  }

  if (query.category && query.category !== "all") {
    filter.category = String(query.category).trim();
  }

  if (query.district && query.district !== "all") {
    filter.district = String(query.district).trim();
  }

  if (query.status && query.status !== "all") {
    filter.status = String(query.status).trim();
  }

  let sort = { createdAt: -1 };
  switch (query.sort) {
    case "price-asc":
      sort = { pricePerKg: 1, createdAt: -1 };
      break;
    case "price-desc":
      sort = { pricePerKg: -1, createdAt: -1 };
      break;
    case "harvest-soonest":
      sort = { harvestDate: 1 };
      break;
    case "newest":
    default:
      sort = { createdAt: -1 };
      break;
  }

  const [batches, total] = await Promise.all([
    Batch.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Batch.countDocuments(filter),
  ]);

  return {
    batches,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 0,
  };
}

export async function getBatchById(id) {
  const batch = await Batch.findById(id).lean();
  if (!batch) throw createHttpError(404, "Batch not found", "BATCH_NOT_FOUND");
  return batch;
}

export async function createBatch(operator, payload) {
  const crop = await Crop.findById(payload.cropId).lean();
  if (!crop) throw createHttpError(404, "Crop not found", "CROP_NOT_FOUND");
  if (!crop.isActive) {
    throw createHttpError(400, "Inactive crops cannot be used for new batches", "CROP_INACTIVE");
  }

  return Batch.create({
    cropId: crop._id,
    cropName: crop.name,
    category: crop.category,
    title: payload.title,
    description: payload.description,
    image: payload.image || crop.image || "",
    district: payload.district,
    harvestDate: payload.harvestDate,
    totalKg: payload.totalKg,
    availableKg: payload.totalKg,
    pricePerKg: payload.pricePerKg,
    minOrderKg: payload.minOrderKg,
    deliveryCharge: payload.deliveryCharge,
    status: "open",
    operatorName: operator.name,
    operatorEmail: operator.email,
    farmName: operator.farmName || "",
  });
}

export async function updateBatch(batchId, operator, payload) {
  const batch = await Batch.findById(batchId);
  if (!batch) throw createHttpError(404, "Batch not found", "BATCH_NOT_FOUND");
  if (batch.operatorEmail !== operator.email) {
    throw createHttpError(403, "You can only edit your own batches", "FORBIDDEN");
  }
  if (batch.status !== "open") {
    throw createHttpError(400, "Editing is allowed only while batch status is open", "BATCH_LOCKED");
  }

  const soldKg = batch.totalKg - batch.availableKg;
  const nextTotalKg = payload.totalKg !== undefined ? payload.totalKg : batch.totalKg;
  const nextMinOrderKg = payload.minOrderKg !== undefined ? payload.minOrderKg : batch.minOrderKg;

  if (nextTotalKg < soldKg) {
    throw createHttpError(
      400,
      `totalKg (${nextTotalKg}) cannot be lower than already sold kg (${soldKg})`,
      "INVALID_TOTAL_KG"
    );
  }
  if (nextMinOrderKg > nextTotalKg) {
    throw createHttpError(
      400,
      "Minimum order quantity cannot exceed total quantity",
      "INVALID_MIN_ORDER"
    );
  }

  if (payload.title !== undefined) batch.title = payload.title;
  if (payload.description !== undefined) batch.description = payload.description;
  if (payload.image !== undefined) batch.image = payload.image;
  if (payload.district !== undefined) batch.district = payload.district;
  if (payload.harvestDate !== undefined) batch.harvestDate = payload.harvestDate;
  if (payload.pricePerKg !== undefined) batch.pricePerKg = payload.pricePerKg;
  if (payload.minOrderKg !== undefined) batch.minOrderKg = payload.minOrderKg;
  if (payload.deliveryCharge !== undefined) batch.deliveryCharge = payload.deliveryCharge;

  if (payload.totalKg !== undefined) {
    batch.totalKg = nextTotalKg;
    batch.availableKg = nextTotalKg - soldKg;
  }

  await batch.save();
  return batch.toObject();
}

export async function deleteBatch(batchId, operator) {
  const batch = await Batch.findById(batchId).lean();
  if (!batch) throw createHttpError(404, "Batch not found", "BATCH_NOT_FOUND");
  if (batch.operatorEmail !== operator.email) {
    throw createHttpError(403, "You can only delete your own batches", "FORBIDDEN");
  }

  const blockingOrder = await Order.findOne({
    batchId: batch._id,
    $or: [{ status: "confirmed" }, { paymentStatus: "paid" }, { paymentStatus: "refund_pending" }],
  }).lean();

  if (blockingOrder) {
    throw createHttpError(
      409,
      "Cannot delete a batch that has confirmed or paid orders",
      "BATCH_HAS_ORDERS"
    );
  }

  await Batch.findByIdAndDelete(batchId);
  return batch;
}

export async function updateBatchStatus(batchId, operator, nextStatus) {
  const batch = await Batch.findById(batchId);
  if (!batch) throw createHttpError(404, "Batch not found", "BATCH_NOT_FOUND");
  if (batch.operatorEmail !== operator.email) {
    throw createHttpError(403, "You can only update your own batches", "FORBIDDEN");
  }

  const currentStatus = batch.status;
  const allowedTransitions = {
    open: ["dispatched", "cancelled"],
    dispatched: ["delivered"],
    delivered: [],
    cancelled: [],
  };

  if (!allowedTransitions[currentStatus]?.includes(nextStatus)) {
    throw createHttpError(
      400,
      `Invalid status transition from ${currentStatus} to ${nextStatus}`,
      "INVALID_STATUS_TRANSITION"
    );
  }

  await withTransaction(async (session) => {
    batch.status = nextStatus;
    await batch.save(session ? { session } : undefined);
    const opts = session ? { session } : undefined;

    if (nextStatus === "dispatched") {
      await Order.updateMany(
        { batchId: batch._id, status: "confirmed" },
        { $set: { status: "dispatched" } },
        opts
      );
    } else if (nextStatus === "delivered") {
      await Order.updateMany(
        { batchId: batch._id, status: "dispatched" },
        { $set: { status: "delivered" } },
        opts
      );
    } else if (nextStatus === "cancelled") {
      await Order.updateMany(
        { batchId: batch._id, status: "confirmed" },
        { $set: { status: "cancelled", paymentStatus: "refund_pending" } },
        opts
      );
    }
  });

  return batch.toObject();
}

export async function getBatchOrdersWithSummary(batchId, operator) {
  const batch = await Batch.findById(batchId).lean();
  if (!batch) throw createHttpError(404, "Batch not found", "BATCH_NOT_FOUND");
  if (batch.operatorEmail !== operator.email) {
    throw createHttpError(403, "You can only view buyers for your own batches", "FORBIDDEN");
  }

  const orders = await Order.find({ batchId: batch._id }).sort({ createdAt: -1 }).lean();

  const paidOrders = orders.filter((o) => o.paymentStatus === "paid" || o.paymentStatus === "refund_pending");
  const kgSold = paidOrders.reduce((sum, o) => sum + (o.quantityKg || 0), 0);
  const revenue = orders
    .filter((o) => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  return {
    summary: {
      totalOrders: orders.length,
      kgSold,
      remainingKg: batch.availableKg,
      revenue,
    },
    orders: orders.map((o) => ({
      _id: o._id,
      buyerName: o.buyerName,
      buyerEmail: o.buyerEmail,
      buyerPhone: o.buyerPhone,
      deliveryDistrict: o.deliveryDistrict,
      deliveryAddress: o.deliveryAddress,
      quantityKg: o.quantityKg,
      totalAmount: o.totalAmount,
      status: o.status,
      paymentStatus: o.paymentStatus,
      tranId: o.tranId,
      createdAt: o.createdAt,
    })),
  };
}
