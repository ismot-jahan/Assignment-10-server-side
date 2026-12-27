import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
  batchId: { type: mongoose.Schema.Types.ObjectId, ref: "Batch", required: true, index: true },
  tranId: { type: String, required: true, unique: true, index: true },
  valId: { type: String, default: "" },
  amount: { type: Number, required: true },
  currency: { type: String, default: "BDT" },
  status: { type: String, enum: ["VALID", "FAILED", "CANCELLED"], required: true, index: true },
  cardType: { type: String, default: "" },
  buyerEmail: { type: String, required: true, lowercase: true, index: true },
  operatorEmail: { type: String, required: true, lowercase: true, index: true },
  cropName: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

export const Payment = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);
