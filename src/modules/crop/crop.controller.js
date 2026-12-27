import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import { createCropSchema, updateCropSchema } from "./crop.validation.js";
import { listCrops, getCropById, createCrop, updateCrop, deleteCrop } from "./crop.service.js";

export const getCrops = asyncHandler(async (req, res) => {
  const includeInactive = req.query.includeInactive === "true";
  const crops = await listCrops({ includeInactive });
  return sendSuccess(res, 200, { crops });
});

export const getCrop = asyncHandler(async (req, res) => {
  const crop = await getCropById(req.params.id);
  return sendSuccess(res, 200, { crop });
});

export const postCrop = asyncHandler(async (req, res) => {
  const parsed = createCropSchema.parse(req.body);
  const crop = await createCrop(parsed);
  return sendSuccess(res, 201, { crop }, "Crop created");
});

export const patchCrop = asyncHandler(async (req, res) => {
  const parsed = updateCropSchema.parse(req.body);
  const crop = await updateCrop(req.params.id, parsed);
  return sendSuccess(res, 200, { crop }, "Crop updated");
});

export const removeCrop = asyncHandler(async (req, res) => {
  const crop = await deleteCrop(req.params.id);
  return sendSuccess(res, 200, { crop }, "Crop deleted");
});
