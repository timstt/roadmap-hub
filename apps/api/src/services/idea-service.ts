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
     RETURNING id, product_id, author_id, title, description, status`,
    [product.id, authorId, title, description],
  );

  return ideaResult.rows[0];
}
