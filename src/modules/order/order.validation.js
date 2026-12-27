import { z } from "zod";

export const createOrderSchema = z.object({
  batchId: z.string().trim().min(1),
  buyerName: z.string().trim().min(2).max(120),
  buyerPhone: z.string().trim().min(6).max(30),
  deliveryDistrict: z.string().trim().min(2).max(60),
  deliveryAddress: z.string().trim().min(5).max(300),
  quantityKg: z.coerce.number().int().positive(),
});
