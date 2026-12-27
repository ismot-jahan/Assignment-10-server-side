import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  image: z.string().trim().url().or(z.literal("")).optional(),
  phone: z.string().trim().max(30).optional(),
  district: z.string().trim().max(60).optional(),
  address: z.string().trim().max(250).optional(),
  farmName: z.string().trim().max(120).optional(),
});
