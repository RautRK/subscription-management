// src/jobs/handlers/sendReminder.js
import Reminder from "../../models/Reminder.js";
import Notification from "../../models/Notification.js";

/**
 * Registers the "send-reminder" agenda job.
 * We get `io` from initAgenda(io) so we can emit to the user's room.
 */
export default function registerSendReminder(agenda, io) {
  agenda.define("send-reminder", { concurrency: 10 }, async (job, done) => {
    try {
      const { reminderId } = job.attrs.data || {};
      if (!reminderId) return done();

      const reminder = await Reminder.findById(reminderId);
      if (!reminder) return done();
      if (reminder.status !== "pending") return done();

      // Create an in-app notification
      const notif = await Notification.create({
        userId: reminder.userId,
        type: "reminder",
        title: "Reminder",
        body: `${reminder.title} on ${new Date(reminder.date).toLocaleString()}`,
      });

      // Mark reminder as sent
      reminder.status = "sent";
      reminder.sentAt = new Date();
      await reminder.save();

      // Emit to this user's room
      const room = `user:${reminder.userId.toString()}`;

      // (A) push the notification card
      io.to(room).emit("notification:new", {
        _id: notif._id,
        type: notif.type,
        title: notif.title,
        body: notif.body,
        read: notif.read,
        createdAt: notif.createdAt,
      });

      // (B) live-update the reminder row in the table
      io.to(room).emit("reminder:updated", {
        _id: reminder._id,
        status: reminder.status,
        sentAt: reminder.sentAt,
        // include fields your UI renders so it can merge without refetch
        title: reminder.title,
        date: reminder.date,
        notes: reminder.notes,
        productId: reminder.productId,
        createdAt: reminder.createdAt,
      });

      return done();
    } catch (err) {
      console.error("send-reminder job error:", err);
      return done(err);
    }
  });
}
