import { body, param } from "express-validator";
import { validate } from "../middleware/validate.js";
import {
  createReminder,
  listReminders,
  cancelReminder,
  deleteReminder,
} from "../services/reminderService.js";

export const createReminderValidators = [
  body("title").isString().trim().isLength({ min: 1 }).withMessage("title required"),
  body("date").isISO8601().withMessage("date must be ISO8601"),
  body("notes").optional().isString(),
  body("productId").optional().isString(),
  validate,
];

export async function createReminderController(req, res, next) {
  try {
    const { title, date, notes, productId } = req.body;

    const reminder = await createReminder({
      userId: req.user.id,
      title,
      date,
      notes,
      productId,
    });

    // 🔴 push new/updated reminder to this user's room
    req.io?.to(`user:${req.user.id}`).emit("reminder:updated", reminder);

    res.json(reminder);
  } catch (err) {
    next(err);
  }
}

export async function listRemindersController(req, res, next) {
  try {
    const reminders = await listReminders(req.user.id);
    res.json(reminders);
  } catch (err) {
    next(err);
  }
}

export const cancelReminderValidators = [param("id").isMongoId(), validate];

export async function cancelReminderController(req, res, next) {
  try {
    const r = await cancelReminder({ userId: req.user.id, id: req.params.id });

    // 🔴 notify clients so status flips to "canceled" immediately
    req.io?.to(`user:${req.user.id}`).emit("reminder:updated", r);

    res.json(r);
  } catch (err) {
    next(err);
  }
}

export const deleteReminderValidators = [param("id").isMongoId(), validate];

export async function deleteReminderController(req, res, next) {
  try {
    const r = await deleteReminder({ userId: req.user.id, id: req.params.id });

    // 🔴 ask clients to remove the reminder row
    req.io?.to(`user:${req.user.id}`).emit("reminder:deleted", { _id: r._id });

    res.json(r);
  } catch (err) {
    next(err);
  }
}
