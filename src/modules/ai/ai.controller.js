import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import { aiAssistantSchema } from "./ai.validation.js";
import { askHarvestAssistant } from "./ai.service.js";

export const postAssistant = asyncHandler(async (req, res) => {
  const parsed = aiAssistantSchema.parse(req.body);
  const result = await askHarvestAssistant(parsed.message);
  return sendSuccess(res, 200, result);
});
