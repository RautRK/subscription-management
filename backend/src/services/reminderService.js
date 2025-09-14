import Reminder from "../models/Reminder.js";
import { getAgenda } from "../jobs/agenda.js";

export async function createReminder({ userId, title, date, notes, productId }) {
  const reminder = await Reminder.create({
    userId,
    title,
    date,
    notes,
    productId,
  });

  // schedule job
  const when = new Date(date);
  const agenda = getAgenda();
  const job = await agenda.schedule(when, "send-reminder", { reminderId: String(reminder._id) });
  // store job id for potential cancel/reschedule
  reminder.jobId = String(job.attrs._id);
  await reminder.save();

  return reminder;
}

export async function listReminders(userId) {
  return Reminder.find({ userId }).sort({ date: -1 });
}

export async function cancelReminder({ userId, id }) {
  const reminder = await Reminder.findOne({ _id: id, userId });
  if (!reminder) throw new Error("Not found");

  if (reminder.jobId) {
    const agenda = getAgenda();
    await agenda.cancel({ _id: reminder.jobId });
  }
  reminder.status = "canceled";
  await reminder.save();
  return reminder;
}

export async function deleteReminder({ userId, id }) {
  const reminder = await Reminder.findOne({ _id: id, userId });
  if (!reminder) throw new Error("Not found");

  if (reminder.jobId) {
    const agenda = getAgenda();
    await agenda.cancel({ _id: reminder.jobId });
  }
  await Reminder.deleteOne({ _id: id });
  return { deleted: true };
}
