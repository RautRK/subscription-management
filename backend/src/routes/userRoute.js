import { Router } from "express";
import { UserController } from "../controllers/userController.js";
import { authenticate, authorize, requireAdmin } from "../middleware/auth.js";
import { Roles } from "../constants/roles.js";

const router = Router();

router.get(
  "/me",
  authenticate,
  authorize(Roles.USER,Roles.ADMIN, Roles.SUPERADMIN),
  UserController.getMe
);

router.get("/admin/panel", authenticate, requireAdmin, UserController.adminPanel);

export default router;
