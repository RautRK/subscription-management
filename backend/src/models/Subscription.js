import mongoose from "mongoose";

const SubscriptionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userEmail: { type: String, required: true },

    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true },

    plan: { type: String, enum: ["monthly", "yearly"], required: true },
    startDate: { type: Date, required: true },
    renewsOn: { type: Date, required: true },

    status: { type: String, enum: ["active", "canceled", "past_due"], default: "active" },

    // linkage to payment
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: "Payment", required: true },
  },
  { timestamps: true }
);

SubscriptionSchema.set("toJSON", {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  }
});

export default mongoose.model("Subscription", SubscriptionSchema);
