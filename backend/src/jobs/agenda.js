import Agenda from "agenda";
import registerSendReminder from "./handlers/sendReminder.js";

let agenda;

export async function initAgenda(io) {
  if (agenda) return agenda;
  agenda = new Agenda({
    db: { address:process.env.MONGO_URI, collection: "agendaJobs" },
    processEvery: "10 seconds",
    maxConcurrency: 20,
    defaultConcurrency: 5,
  });

  // Register job handlers (inject io so jobs can emit socket events)
  registerSendReminder(agenda, io);

  await agenda.start();
  return agenda;
}

export function getAgenda() {
  if (!agenda) throw new Error("Agenda not initialized");
  return agenda;
}
