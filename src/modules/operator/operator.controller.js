import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import { getOperatorBatches, getOperatorStats } from "./operator.service.js";

export const myBatches = asyncHandler(async (req, res) => {
  const batches = await getOperatorBatches(req.user.email);
  return sendSuccess(res, 200, { batches });
});

export const myStats = asyncHandler(async (req, res) => {
  const stats = await getOperatorStats(req.user.email);
  return sendSuccess(res, 200, { stats });
});
