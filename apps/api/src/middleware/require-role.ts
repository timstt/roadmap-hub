import type { RequestHandler } from "express";
import { AppError } from "../errors/app-error.js";
import type { AuthUser } from "./require-auth.js";

export function requireRole(role: AuthUser["role"]): RequestHandler {
  return (req, _res, next) => {
    if (req.user?.role !== role) {
      throw new AppError(403, "Forbidden");
    }
    next();
  };
}