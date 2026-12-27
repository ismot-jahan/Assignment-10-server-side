import { z } from "zod";

export const aiAssistantSchema = z.object({
  message: z.string().trim().min(2).max(1000),
});
