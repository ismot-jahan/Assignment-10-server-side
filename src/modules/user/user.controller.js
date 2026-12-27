import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendSuccess } from "../../utils/apiResponse.js";
import { updateProfileSchema } from "./user.validation.js";
import { getProfileByEmail, updateProfileByEmail } from "./user.service.js";

export const getMe = asyncHandler(async (req, res) => {
  const user = await getProfileByEmail(req.user.email);
  return sendSuccess(res, 200, { user });
});

export const updateMe = asyncHandler(async (req, res) => {
  const parsed = updateProfileSchema.parse(req.body);
  const user = await updateProfileByEmail(req.user, parsed);
  return sendSuccess(res, 200, { user }, "Profile updated");
});
