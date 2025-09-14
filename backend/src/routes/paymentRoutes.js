import { Router } from "express";
import {
  // eSewa
  initiateEsewaPayment,
  renderEsewaRedirect,
  esewaSuccess,
  esewaFailure,

  // Khalti
  initiateKhaltiPayment,
  khaltiReturn,

  // Admin
  adminSetPaymentStatus,
  adminListPayments,
  adminListSubscriptions,
} from "../controllers/paymentController.js";
import { authenticate, requireAdmin } from "../middleware/auth.js";

const router = Router();

/* eSewa */
router.post("/esewa/initiate", authenticate, initiateEsewaPayment);
router.get("/esewa/redirect/:pid", renderEsewaRedirect);
router.all("/esewa/success", esewaSuccess);
router.all("/esewa/failure", esewaFailure);

/* Khalti */
router.post("/khalti/initiate", authenticate, initiateKhaltiPayment);
router.get("/khalti/return", khaltiReturn);

/* Admin */
router.get("/admin/list", authenticate, requireAdmin, adminListPayments);
router.get("/admin/subscriptions", authenticate, requireAdmin, adminListSubscriptions);
router.patch("/:id/status", authenticate, requireAdmin, adminSetPaymentStatus);

export default router;
