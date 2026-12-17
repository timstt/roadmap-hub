import { errorHandler } from "./middleware/error-handler.js";
import express from "express";
import { healthRouter } from "./routes/health.js";
import { AppError } from "./errors/app-error.js";
import { z } from "zod";
import { validate } from "./middleware/validate.js";

export const app = express();

app.use(express.json());
app.use(healthRouter);
app.get("/boom", () => {
  throw new Error("тестова помилка");
});
app.get("/missing", () => {
  throw new AppError(404, "Idea not found");
});

const testSchema = z.object({
  title: z
    .string({ error: "title is required" })
    .min(3, "title must be at least 3 characters"),
});

app.post("/test", validate(testSchema), (req, res) => {
  res.status(201).json(req.body);
});

app.use(() => {
  throw new AppError(404, "Route not found");
});

app.use(errorHandler);
