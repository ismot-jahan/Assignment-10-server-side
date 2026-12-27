import { z } from "zod";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import {
  getAdminStats,
  listUsers,
  setOperatorVerification,
  listAllBatches,
  listAllPayments,
} from "./admin.service.js";

export const adminStats = asyncHandler(async (req, res) => {
  const stats = await getAdminStats();
  return sendSuccess(res, 200, { stats });
});

export const adminUsers = asyncHandler(async (req, res) => {
  const users = await listUsers(req.query.role);
  return sendSuccess(res, 200, { users });
});

const verifyOperatorSchema = z.object({ isVerified: z.boolean() });

export const verifyOperatorUser = asyncHandler(async (req, res) => {
  const { isVerified } = verifyOperatorSchema.parse(req.body ?? {});
  const user = await setOperatorVerification(req.params.id, isVerified);
  return sendSuccess(res, 200, { user }, "Operator verification updated");
});

export const adminBatches = asyncHandler(async (req, res) => {
  const batches = await listAllBatches(req.query.status);
  return sendSuccess(res, 200, { batches });
});

export const adminPayments = asyncHandler(async (req, res) => {
  const payments = await listAllPayments(req.query.status);
  return sendSuccess(res, 200, { payments });
});
