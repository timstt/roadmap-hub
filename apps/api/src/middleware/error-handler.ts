import type { ErrorRequestHandler } from "express";
import { AppError } from "../errors/app-error.js";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof AppError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
    console.error(err);
  res.status(500).json({ error: "Internal server error" });
};