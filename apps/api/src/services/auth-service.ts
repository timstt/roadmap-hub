import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { config } from "../config.js";
import { getPgErrorCode, PG_UNIQUE_VIOLATION } from "../db/pg-errors.js";
import { pool } from "../db/pool.js";
import { AppError } from "../errors/app-error.js";
import type { LoginInput, RegisterInput } from "../schemas/auth.js";

const BCRYPT_ROUNDS = 12;
const DUMMY_HASH = bcrypt.hashSync("dummy-password", BCRYPT_ROUNDS);

export async function registerUser({ email, password }: RegisterInput) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const result = await pool.query(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email, role`,
      [email, passwordHash],
    );
    return result.rows[0];
  } catch (error) {
    if (getPgErrorCode(error) === PG_UNIQUE_VIOLATION) {
      throw new AppError(409, "Email already registered");
    }
    throw error;
  }
}

export async function loginUser({ email, password }: LoginInput) {
  const result = await pool.query(
    `SELECT id, email, password_hash, role
     FROM users
     WHERE email = $1`,
    [email],
  );
  const user = result.rows[0];

  const isValid = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);

  if (!user || !isValid) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = jwt.sign({ id: user.id, role: user.role }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as NonNullable<SignOptions["expiresIn"]>,
  });

  return { token };
}

export async function getUserById(id: number) {
  const result = await pool.query(
    `SELECT id, email, role
     FROM users
     WHERE id = $1`,
    [id],
  );
  const user = result.rows[0];

  if (!user) {
    throw new AppError(401, "Authentication required");
  }

  return user;
}