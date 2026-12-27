import { User } from "./user.model.js";
import { createHttpError } from "../../utils/apiResponse.js";

export async function getProfileByEmail(email) {
  const user = await User.findOne({ email: email.toLowerCase() }).lean();
  if (!user) throw createHttpError(404, "User not found", "USER_NOT_FOUND");
  return user;
}

export async function updateProfileByEmail(currentUser, payload) {
  const updateFields = {};
  if (payload.name !== undefined) updateFields.name = payload.name;
  if (payload.image !== undefined) updateFields.image = payload.image;
  if (payload.phone !== undefined) updateFields.phone = payload.phone;
  if (payload.district !== undefined) updateFields.district = payload.district;
  if (payload.address !== undefined) updateFields.address = payload.address;
  if (payload.farmName !== undefined && currentUser.role === "operator") {
    updateFields.farmName = payload.farmName;
  }

  if (Object.keys(updateFields).length === 0) {
    // e.g. a non-operator sending only farmName — nothing MongoDB can $set.
    return getProfileByEmail(currentUser.email);
  }

  const updated = await User.findOneAndUpdate(
    { email: currentUser.email },
    { $set: updateFields },
    { new: true }
  ).lean();

  if (!updated) throw createHttpError(404, "User not found", "USER_NOT_FOUND");
  return updated;
}
