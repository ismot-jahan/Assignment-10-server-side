import { Crop } from "./crop.model.js";
import { Batch } from "../batch/batch.model.js";
import { createHttpError } from "../../utils/apiResponse.js";

export async function listCrops({ includeInactive = false } = {}) {
  const filter = includeInactive ? {} : { isActive: true };
  return Crop.find(filter).sort({ name: 1 }).lean();
}

export async function getCropById(id) {
  const crop = await Crop.findById(id).lean();
  if (!crop) throw createHttpError(404, "Crop not found", "CROP_NOT_FOUND");
  return crop;
}

export async function createCrop(payload) {
  return Crop.create(payload);
}

export async function updateCrop(id, payload) {
  const crop = await Crop.findByIdAndUpdate(id, { $set: payload }, { new: true, runValidators: true }).lean();
  if (!crop) throw createHttpError(404, "Crop not found", "CROP_NOT_FOUND");
  return crop;
}

export async function deleteCrop(id) {
  const existingBatch = await Batch.findOne({ cropId: id }).lean();
  if (existingBatch) {
    throw createHttpError(
      409,
      "Cannot delete crop used by harvest batches. Deactivate it instead.",
      "CROP_IN_USE"
    );
  }
  const deleted = await Crop.findByIdAndDelete(id).lean();
  if (!deleted) throw createHttpError(404, "Crop not found", "CROP_NOT_FOUND");
  return deleted;
}
