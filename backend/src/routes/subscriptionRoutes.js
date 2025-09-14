import { Router } from "express";
import { getMySubscriptions, adminGetAllSubscriptions } from "../controllers/subscriptionController.js";
import { authenticate, authorize, requireAdmin } from "../middleware/auth.js";
import { Roles } from "../constants/roles.js";

const router = Router();

/**
 * GET /api/subscriptions/mine
 * Auth: any logged-in user (user/admin/superadmin)
 */
router.get(
  "/mine",
  authenticate,
  authorize(Roles.USER, Roles.ADMIN, Roles.SUPERADMIN),
  getMySubscriptions
);

/**
 * GET /api/subscriptions/admin/list
 * Auth: admin/superadmin only
 */
router.get(
  "/admin/list",
  authenticate,
  requireAdmin,
  adminGetAllSubscriptions
);

export default router;
