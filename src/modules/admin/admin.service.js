import { User } from "../user/user.model.js";
import { Batch } from "../batch/batch.model.js";
import { Payment } from "../payment/payment.model.js";
import { Order } from "../order/order.model.js";
import { createHttpError } from "../../utils/apiResponse.js";

export async function getAdminStats() {
  const [userAgg, totalBatches, revenueAgg, revenueByCategory, monthlyOrders] = await Promise.all([
    User.aggregate([
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          totalOperators: {
            $sum: { $cond: [{ $eq: ["$role", "operator"] }, 1, 0] },
          },
          pendingOperators: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ["$role", "operator"] }, { $eq: ["$isVerified", false] }] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Batch.countDocuments(),
    Payment.aggregate([
      { $match: { status: "VALID" } },
      { $group: { _id: null, totalValidRevenue: { $sum: "$amount" } } },
    ]),
    Batch.aggregate([
      {
        $lookup: {
          from: "payments",
          let: { batchId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $and: [{ $eq: ["$batchId", "$$batchId"] }, { $eq: ["$status", "VALID"] }] },
              },
            },
          ],
          as: "validPayments",
        },
      },
      { $unwind: "$validPayments" },
      {
        $group: {
          _id: "$category",
          revenue: { $sum: "$validPayments.amount" },
        },
      },
      { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([
      { $match: { paymentStatus: "paid" } },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          ordersCount: { $sum: 1 },
          revenue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),
  ]);

  return {
    totalUsers: userAgg[0]?.totalUsers || 0,
    totalOperators: userAgg[0]?.totalOperators || 0,
    pendingOperatorVerification: userAgg[0]?.pendingOperators || 0,
    totalBatches,
    totalValidRevenue: revenueAgg[0]?.totalValidRevenue || 0,
    revenueByCategory: revenueByCategory.map((r) => ({ category: r._id, revenue: r.revenue })),
    monthlyOrders: monthlyOrders.map((m) => ({
      year: m._id.year,
      month: m._id.month,
      ordersCount: m.ordersCount,
      revenue: m.revenue,
    })),
  };
}

export async function listUsers(roleFilter) {
  const filter = {};
  if (roleFilter && roleFilter !== "all") filter.role = roleFilter;
  return User.find(filter).sort({ createdAt: -1 }).lean();
}

export async function setOperatorVerification(userId, isVerified) {
  const user = await User.findById(userId);
  if (!user) throw createHttpError(404, "User not found", "USER_NOT_FOUND");
  if (user.role !== "operator") {
    throw createHttpError(400, "Only operator accounts can be verified", "NOT_AN_OPERATOR");
  }
  user.isVerified = Boolean(isVerified);
  await user.save();
  return user.toObject();
}

export async function listAllBatches(statusFilter) {
  const filter = {};
  if (statusFilter && statusFilter !== "all") filter.status = statusFilter;
  return Batch.find(filter).sort({ createdAt: -1 }).lean();
}

export async function listAllPayments(statusFilter) {
  const filter = {};
  if (statusFilter && statusFilter !== "all") filter.status = statusFilter;
  return Payment.find(filter).sort({ createdAt: -1 }).lean();
}
