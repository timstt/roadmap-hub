import type { RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { config } from "../config.js";
import { AppError } from "../errors/app-error.js";

export type AuthUser = { id: number; role: "user" | "admin" };

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw new AppError(401, "Authentication required");
  }
  const token = header.slice(7);

  let payload: string | JwtPayload;
  try {
    payload = jwt.verify(token, config.jwt.secret, { algorithms: ["HS256"] });
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }

  if (
    typeof payload === "string" ||
    typeof payload.id !== "number" ||
    (payload.role !== "user" && payload.role !== "admin")
  ) {
    throw new AppError(401, "Invalid or expired token");
  }

  req.user = { id: payload.id, role: payload.role };
  next();
};