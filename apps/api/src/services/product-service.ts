import { getPgErrorCode, PG_UNIQUE_VIOLATION } from "../db/pg-errors.js";
import { pool } from "../db/pool.js";
import { AppError } from "../errors/app-error.js";

export async function createProduct(
  name: string,
  slug: string,
  ownerId: number,
) {
  try {
    const result = await pool.query(
      `INSERT INTO products (name, slug, owner_id)
       VALUES ($1, $2, $3)
       RETURNING id, name, slug, owner_id`,
      [name, slug, ownerId],
    );
    return result.rows[0];
  } catch (error) {
    if (getPgErrorCode(error) === PG_UNIQUE_VIOLATION) {
      throw new AppError(409, "Slug already exists");
    }
    throw error;
  }
}