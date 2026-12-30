import {
  getPgErrorCode,
  PG_FOREIGN_KEY_VIOLATION,
  PG_UNIQUE_VIOLATION,
} from "../db/pg-errors.js";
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

export async function createIdea(
  slug: string,
  authorId: number,
  { title, description }: CreateIdeaInput,
) {
  const productResult = await pool.query(
    `SELECT id
     FROM products
     WHERE slug = $1`,
    [slug],
  );
  const product = productResult.rows[0];

  if (!product) {
    throw new AppError(404, "Product not found");
  }

  const ideaResult = await pool.query(
    `INSERT INTO ideas (product_id, author_id, title, description)
     VALUES ($1, $2, $3, $4)
     RETURNING id, product_id, author_id, title, description, status,
               reach, impact, confidence, effort`,
    [product.id, authorId, title, description],
  );

  return ideaResult.rows[0];
}

export async function voteForIdea(userId: number, ideaId: number) {
  try {
    const result = await pool.query(
      `INSERT INTO votes (user_id, idea_id)
       VALUES ($1, $2)
       RETURNING user_id, idea_id, created_at`,
      [userId, ideaId],
    );
    return result.rows[0];
  } catch (error) {
    const code = getPgErrorCode(error);

    if (code === PG_UNIQUE_VIOLATION) {
      throw new AppError(409, "You have already voted for this idea");
    }
    if (code === PG_FOREIGN_KEY_VIOLATION) {
      throw new AppError(404, "Idea not found");
    }
    throw error;
  }
}