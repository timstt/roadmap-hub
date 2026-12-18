import { Router } from "express";
import { requireAuth } from "../middleware/require-auth.js";
import { validate } from "../middleware/validate.js";
import { loginSchema, registerSchema } from "../schemas/auth.js";
import { getUserById, loginUser, registerUser } from "../services/auth-service.js";

export const authRouter = Router();

authRouter.post("/auth/register", validate(registerSchema), async (req, res) => {
  const user = await registerUser(req.body);
  res.status(201).json(user);
});

authRouter.post("/auth/login", validate(loginSchema), async (req, res) => {
  const result = await loginUser(req.body);
  res.json(result);
});

authRouter.get("/auth/me", requireAuth, async (req, res) => {
  const user = await getUserById(req.user!.id);
  res.json(user);
});