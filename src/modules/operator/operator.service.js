import { Batch } from "../batch/batch.model.js";
import { Order } from "../order/order.model.js";

export async function getOperatorBatches(operatorEmail) {
  return Batch.find({ operatorEmail: operatorEmail.toLowerCase() })
    .sort({ createdAt: -1 })
    .lean();
}

export async function getOperatorStats(operatorEmail) {
  const email = operatorEmail.toLowerCase();

  const [batchAgg, orderAgg] = await Promise.all([
    Batch.aggregate([
      { $match: { operatorEmail: email } },
      {
        $group: {
          _id: null,
          totalBatches: { $sum: 1 },
          openBatches: {
            $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] },
          },
        },
      },
    ]),
    Order.aggregate([
      {
        $match: {
          operatorEmail: email,
          paymentStatus: { $in: ["paid", "refund_pending"] },
        },
      },
      {
        $group: {
          _id: null,
          totalKgSold: { $sum: "$quantityKg" },
          totalRevenue: {
            $sum: {
              $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0],
            },
          },
        },
      },
    ]),
  ]);

  return {
    totalBatches: batchAgg[0]?.totalBatches || 0,
    openBatches: batchAgg[0]?.openBatches || 0,
    totalKgSold: orderAgg[0]?.totalKgSold || 0,
    totalRevenue: orderAgg[0]?.totalRevenue || 0,
  };
}
