import express from "express";
import { errorHandler } from "./middleware/error-handler.js";
import { AppError } from "./errors/app-error.js";
import { healthRouter } from "./routes/health.js";
import { authRouter } from "./routes/auth.js";
import { ideasRouter } from "./routes/ideas.js"; 

export const app = express();

app.use(express.json());
app.use(healthRouter);
app.use(authRouter);
app.use(ideasRouter); 

app.use(() => {
  throw new AppError(404, "Route not found");
});

app.use(errorHandler);