import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    image: { type: String, default: "" },
    role: { type: String, enum: ["user", "operator", "admin"], default: "user" },
    phone: { type: String, default: "", trim: true },
    district: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },
    farmName: { type: String, default: "", trim: true },
    isVerified: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  {
    collection: "users",
    strict: false, // Preserve BetterAuth fields on the shared users collection
  }
);

export const User = mongoose.models.User || mongoose.model("User", userSchema);
