import Notification from "../models/Notification.js";

export async function listNotifications(userId, { limit = 50 } = {}) {
  return Notification.find({ userId }).sort({ createdAt: -1 }).limit(limit);
}

export async function markAllRead(userId) {
  await Notification.updateMany({ userId, read: false }, { $set: { read: true } });
  return { updated: true };
}
