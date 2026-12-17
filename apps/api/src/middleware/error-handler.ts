import type { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  // 1. виведи err у консоль, щоб ТИ бачив, що зламалось
  // 2. відповідай кодом 500 і JSON з текстом "Internal server error"
};