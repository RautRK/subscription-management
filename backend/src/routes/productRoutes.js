import { Router } from "express";
import { upload } from "../middleware/upload.js";
import {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";

const router = Router();

/**
 * @route   POST /api/products
 * @desc    Create product (multipart/form-data)
 * @fields  name, description, priceNpr, billingInterval (monthly|yearly), subscriptionStart(YYYY-MM-DD), image(file)
 */
router.post("/", upload.single("image"), createProduct);

/**
 * @route   GET /api/products
 * @desc    List all
 */
router.get("/", getProducts);

/**
 * @route   GET /api/products/:id
 * @desc    Get by id
 */
router.get("/:id", getProductById);

/**
 * @route   PATCH /api/products/:id
 * @desc    Update product (supports image update)
 */
router.patch("/:id", upload.single("image"), updateProduct);

/**
 * @route   DELETE /api/products/:id
 * @desc    Delete product
 */
router.delete("/:id", deleteProduct);

export default router;
