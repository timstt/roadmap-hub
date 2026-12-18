import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { registerSchema } from "../schemas/auth.js";
import { registerUser } from "../services/auth-service.js";

export const authRouter = Router();

authRouter.post("/auth/register", validate(registerSchema), async (req, res) => {
  const user = await registerUser(req.body);
  res.status(201).json(user);
});