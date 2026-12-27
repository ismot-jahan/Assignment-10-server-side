import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import {
  createBatchSchema,
  updateBatchSchema,
  updateBatchStatusSchema,
} from "./batch.validation.js";
import {
  listBatches,
  getBatchById,
  createBatch,
  updateBatch,
  deleteBatch,
  updateBatchStatus,
  getBatchOrdersWithSummary,
} from "./batch.service.js";

export const getBatches = asyncHandler(async (req, res) => {
  const result = await listBatches(req.query);
  return res.status(200).json({ success: true, ...result });
});

export const getBatch = asyncHandler(async (req, res) => {
  const batch = await getBatchById(req.params.id);
  return sendSuccess(res, 200, { batch });
});

export const postBatch = asyncHandler(async (req, res) => {
  const parsed = createBatchSchema.parse(req.body);
  const batch = await createBatch(req.user, parsed);
  return sendSuccess(res, 201, { batch }, "Batch created");
});

export const patchBatch = asyncHandler(async (req, res) => {
  const parsed = updateBatchSchema.parse(req.body);
  const batch = await updateBatch(req.params.id, req.user, parsed);
  return sendSuccess(res, 200, { batch }, "Batch updated");
});

export const removeBatch = asyncHandler(async (req, res) => {
  const batch = await deleteBatch(req.params.id, req.user);
  return sendSuccess(res, 200, { batch }, "Batch deleted");
});

export const patchBatchStatus = asyncHandler(async (req, res) => {
  const parsed = updateBatchStatusSchema.parse(req.body);
  const batch = await updateBatchStatus(req.params.id, req.user, parsed.status);
  return sendSuccess(res, 200, { batch }, "Batch status updated");
});

export const getBatchOrders = asyncHandler(async (req, res) => {
  const data = await getBatchOrdersWithSummary(req.params.id, req.user);
  return sendSuccess(res, 200, data);
});
