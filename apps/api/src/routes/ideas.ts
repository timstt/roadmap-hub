import { Router } from "express";
import { AppError } from "../errors/app-error.js";
import { requireAuth } from "../middleware/require-auth.js";
import { requireRole } from "../middleware/require-role.js";
import { validate } from "../middleware/validate.js";
import { createIdeaSchema, updateIdeaStatusSchema } from "../schemas/ideas.js";
import { createIdea, updateIdeaStatus, voteForIdea } from "../services/idea-service.js";

export const ideasRouter = Router();

function parseIdeaId(value: string): number {
  const id = Number(value);

  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    throw new AppError(400, "Invalid idea id");
  }

  return id;
}

ideasRouter.patch(
  "/ideas/:id/status",
  requireAuth,
  requireRole("admin"),
  validate(updateIdeaStatusSchema),
  async (req, res) => {
    const id = parseIdeaId(req.params.id);

    if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
      throw new AppError(400, "Invalid idea id");
    }

    const idea = await updateIdeaStatus(id, req.body.status);
    res.json(idea);
  },
);

ideasRouter.post(
  "/products/:slug/ideas",
  requireAuth,
  validate(createIdeaSchema),
  async (req, res) => {
    const idea = await createIdea(req.params.slug, req.user!.id, req.body);
    res.status(201).json(idea);
  },
);

ideasRouter.post("/ideas/:id/vote", requireAuth, async (req, res) => {
  const ideaId = parseIdeaId(req.params.id);
  const vote = await voteForIdea(req.user!.id, ideaId);
  res.status(201).json(vote);
});