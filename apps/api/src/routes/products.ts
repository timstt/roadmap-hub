import { Router } from "express";
import { requireAuth } from "../middleware/require-auth.js";
import { requireRole } from "../middleware/require-role.js";
import { validate } from "../middleware/validate.js";
import { createProductSchema } from "../schemas/products.js";
import { createProduct } from "../services/product-service.js";

export const productsRouter = Router();

productsRouter.post(
  "/products",
  requireAuth,
  requireRole("admin"),
  validate(createProductSchema),
  async (req, res) => {
    const { name, slug } = req.body;
    const product = await createProduct(name, slug, req.user!.id);
    res.status(201).json(product);
  },
);