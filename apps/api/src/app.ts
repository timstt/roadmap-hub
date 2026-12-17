import { errorHandler } from "./middleware/error-handler.js";
import express from "express";
import { healthRouter } from "./routes/health.js";



export const app = express();

app.use(express.json());
app.use(healthRouter);
app.get("/boom", () => {
  throw new Error("тестова помилка");
});

app.use(errorHandler);