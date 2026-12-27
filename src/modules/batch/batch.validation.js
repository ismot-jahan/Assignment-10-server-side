import { z } from "zod";

const futureDateSchema = z.coerce.date().refine((d) => d.getTime() > Date.now(), {
  message: "Harvest date must be in the future",
});

export const createBatchSchema = z
  .object({
    cropId: z.string().trim().min(1),
    title: z.string().trim().min(3).max(160),
    description: z.string().trim().min(10).max(2000),
    image: z.string().trim().url().or(z.literal("")).optional().default(""),
    district: z.string().trim().min(2).max(60),
    harvestDate: futureDateSchema,
    totalKg: z.coerce.number().int().positive(),
    pricePerKg: z.coerce.number().positive(),
    minOrderKg: z.coerce.number().int().positive(),
    deliveryCharge: z.coerce.number().min(0),
  })
  .refine((data) => data.minOrderKg <= data.totalKg, {
    message: "Minimum order quantity cannot exceed total quantity",
    path: ["minOrderKg"],
  });

export const updateBatchSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  image: z.string().trim().url().or(z.literal("")).optional(),
  district: z.string().trim().min(2).max(60).optional(),
  harvestDate: futureDateSchema.optional(),
  totalKg: z.coerce.number().int().positive().optional(),
  pricePerKg: z.coerce.number().positive().optional(),
  minOrderKg: z.coerce.number().int().positive().optional(),
  deliveryCharge: z.coerce.number().min(0).optional(),
});

export const updateBatchStatusSchema = z.object({
  status: z.enum(["dispatched", "delivered", "cancelled"]),
});
