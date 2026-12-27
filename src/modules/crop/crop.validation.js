import { z } from "zod";
import { CROP_CATEGORIES } from "./crop.model.js";

export const createCropSchema = z.object({
  name: z.string().trim().min(2).max(100),
  category: z.enum(CROP_CATEGORIES),
  image: z.string().trim().url().or(z.literal("")).optional().default(""),
  season: z.string().trim().max(80).optional().default(""),
  description: z.string().trim().max(500).optional().default(""),
  isActive: z.boolean().optional().default(true),
});

export const updateCropSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  category: z.enum(CROP_CATEGORIES).optional(),
  image: z.string().trim().url().or(z.literal("")).optional(),
  season: z.string().trim().max(80).optional(),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
});
