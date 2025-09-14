import { Router } from "express";
import { authenticate } from "../middleware/auth.js";
import {
  createReminderValidators,
  createReminderController,
  listRemindersController,
  cancelReminderValidators,
  cancelReminderController,
  deleteReminderValidators,
  deleteReminderController,
} from "../controllers/reminderController.js";

const router = Router();

router.use(authenticate);

// GET /reminders
router.get("/", listRemindersController);

// POST /reminders
router.post("/", createReminderValidators, createReminderController);

// POST /reminders/:id/cancel
router.post("/:id/cancel", cancelReminderValidators, cancelReminderController);

// DELETE /reminders/:id
router.delete("/:id", deleteReminderValidators, deleteReminderController);

export default router;
