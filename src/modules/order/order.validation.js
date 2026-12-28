import { z } from "zod";

// Accept the spec field names (`phone`, `quantity`) as aliases for the
// canonical stored fields (`buyerPhone`, `quantityKg`) so both existing
// clients and new spec-shaped clients work. Unknown fields (e.g. any
// client-sent price/total) are stripped by the object schema — pricing is
// always calculated server-side. `buyerName` is optional: when omitted it is
// taken from the authenticated session in the service layer.
const normalizeAliases = (input) => {
  if (input && typeof input === "object") {
    const out = { ...input };
    if (out.buyerPhone === undefined && out.phone !== undefined) out.buyerPhone = out.phone;
    if (out.quantityKg === undefined && out.quantity !== undefined) out.quantityKg = out.quantity;
    return out;
  }
  return input;
};

export const createOrderSchema = z.preprocess(
  normalizeAliases,
  z.object({
    batchId: z.string().trim().min(1),
    buyerName: z.string().trim().min(2).max(120).optional(),
    buyerPhone: z.string().trim().min(6).max(30),
    deliveryDistrict: z.string().trim().min(2).max(60),
    deliveryAddress: z.string().trim().min(5).max(300),
    quantityKg: z.coerce.number().int().positive(),
  })
);
