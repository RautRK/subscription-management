import { listNotifications, markAllRead } from "../services/notificationService.js";

export async function listNotificationsController(req, res) {
  const out = await listNotifications(req.user.id, { limit: 100 });
  res.json(out);
}

export async function markAllReadController(req, res) {
  const out = await markAllRead(req.user.id);
  res.json(out);
}
