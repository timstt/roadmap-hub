import { z } from "zod";

export const updateIdeaStatusSchema = z.object({
  status: z.enum(["new", "planned", "in_progress", "shipped"]),
});

export type UpdateIdeaStatusInput = z.infer<typeof updateIdeaStatusSchema>;