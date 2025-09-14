import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import {
  listNotificationsController,
  markAllReadController,
} from "../controllers/notificationController.js";

const router = Router();

router.use(authenticate);

// GET /notifications
router.get("/", listNotificationsController);

// POST /notifications/mark-all-read
router.post("/mark-all-read", markAllReadController);

export default router;
