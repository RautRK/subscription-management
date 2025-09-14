import mongoose from "mongoose";

const PaymentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userEmail: { type: String, required: true },

    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true },

    // Generic
    gateway: { type: String, enum: ["eSewa", "Khalti"], required: true, default: "eSewa" },

    // Your order id (for both gateways). For eSewa it's transaction_uuid. For Khalti we use purchase_order_id.
    pid: { type: String, required: true, unique: true },

    // eSewa-only fields
    refId: { type: String },                     // eSewa transaction_code / ref id
    amt: { type: Number, required: true },       // base amount (in NPR/rupees)
    txAmt: { type: Number, default: 0 },         // tax
    psc: { type: Number, default: 0 },           // service charge
    pdc: { type: Number, default: 0 },           // delivery charge
    tAmt: { type: Number, required: true },      // total = amt + txAmt + psc + pdc

    // Khalti-only fields
    pidx: { type: String },                      // returned by Khalti initiate
    transactionId: { type: String },             // Khalti transaction_id (lookup)
    amountPaisa: { type: Number },               // for Khalti we also keep paisa

    status: { type: String, enum: ["pending", "paid", "failed"], default: "pending" },
    verified: { type: Boolean, default: false },

    raw: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

PaymentSchema.set("toJSON", {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  }
});

export default mongoose.model("Payment", PaymentSchema);
