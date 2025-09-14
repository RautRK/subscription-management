import mongoose from "mongoose";

const ReminderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    date: { type: Date, required: true, index: true }, // when to fire
    notes: { type: String },
    productId: { type: String }, // keep string to match your Product id type
    status: { type: String, enum: ["pending", "sent", "canceled"], default: "pending", index: true },
    jobId: { type: String }, // agenda job id for cancellation/reschedule
  },
  { timestamps: true }
);

export default mongoose.model("Reminder", ReminderSchema);
