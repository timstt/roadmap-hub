import { z } from "zod";

export const createProductSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  slug: z
    .string()
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      "Slug may contain lowercase letters and digits, separated by single hyphens",
    ),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;