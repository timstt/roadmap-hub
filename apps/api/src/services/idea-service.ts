import { pool } from "../db/pool.js";
import { AppError } from "../errors/app-error.js";
import type { CreateIdeaInput, UpdateIdeaStatusInput } from "../schemas/ideas.js";

export async function updateIdeaStatus(
  id: number,
  status: UpdateIdeaStatusInput["status"],
) {
  const result = await pool.query(
    `UPDATE ideas
     SET status = $1
     WHERE id = $2
     RETURNING id, product_id, author_id, title, description, status,
               reach, impact, confidence, effort`,
    [status, id],
  );
  const idea = result.rows[0];

  if (!idea) {
    throw new AppError(404, "Idea not found");
  }

  return idea;
}

