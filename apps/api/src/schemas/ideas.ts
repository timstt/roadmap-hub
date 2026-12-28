import { z } from "zod";

export const updateIdeaStatusSchema = z.object({
  status: z.enum(["new", "planned", "in_progress", "shipped"]),
});

export type UpdateIdeaStatusInput = z.infer<typeof updateIdeaStatusSchema>;

export const createIdeaSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().optional(),
});

export type CreateIdeaInput = z.infer<typeof createIdeaSchema>;