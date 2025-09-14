import axios from "axios";
import Payment from "../models/Payment.js";
import Subscription from "../models/Subscription.js";
import  {Product}  from "../models/Product.js";            // your Product default export (adjust if needed)
import { ESEWA_STATUS_URL_BASE } from "../utils/esewa.js";
import { khaltiInitiate, khaltiLookup } from "../utils/khalti.js";

const MERCHANT_CODE = process.env.ESEWA_MERCHANT_CODE || "EPAYTEST";
const BASE_URL = process.env.BASE_URL || "http://localhost:4000";
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

/* ------------------------------ eSewa ------------------------------ */

export async function createEsewaPayment({ user, productId }) {
  const product = await Product.findById(productId).lean();
  if (!product) throw new Error("Product not found");

  const amt = Number(product.priceNpr ?? 0);
  const txAmt = Number(process.env.ESEWA_TAX ?? 0);
  const psc = Number(process.env.ESEWA_SERVICE_CHARGE ?? 0);
  const pdc = Number(process.env.ESEWA_DELIVERY_CHARGE ?? 0);
  const tAmt = amt + txAmt + psc + pdc;

  const pid = `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  const payment = await Payment.create({
    userId: user.id,
    userEmail: user.email,
    productId: product._id,
    productName: product.name,

    gateway: "eSewa",
    pid, amt, txAmt, psc, pdc, tAmt,

    status: "pending",
    verified: false,
  });

  return { payment, product };
}

export async function getPaymentByPid(pid) {
  return Payment.findOne({ pid }).lean();
}

export async function markPaymentVerified({ pid, refId, raw }) {
  const payment = await Payment.findOne({ pid });
  if (!payment) throw new Error("Payment not found");

  payment.status = "paid";
  payment.verified = true;
  if (refId) payment.refId = refId;
  payment.raw = { ...(payment.raw || {}), success: raw };
  await payment.save();

  return payment;
}

export async function markPaymentFailed({ pid, raw }) {
  const payment = await Payment.findOne({ pid });
  if (!payment) throw new Error("Payment not found");

  payment.status = "failed";
  payment.verified = false;
  payment.raw = { ...(payment.raw || {}), failure: raw };
  await payment.save();

  return payment;
}

export async function createSubscriptionForPayment(payment) {
  const product = await Product.findById(payment.productId).lean();
  if (!product) throw new Error("Product not found for subscription");

  const start = new Date();
  const renew = new Date(start);
  if (product.billingInterval === "monthly") renew.setMonth(renew.getMonth() + 1);
  else renew.setFullYear(renew.getFullYear() + 1);

  const sub = await Subscription.create({
    userId: payment.userId,
    userEmail: payment.userEmail,
    productId: payment.productId,
    productName: payment.productName,
    plan: product.billingInterval,
    startDate: start,
    renewsOn: renew,
    status: "active",
    paymentId: payment._id,
  });

  return sub;
}

export async function adminUpdatePaymentStatus({ id, status }) {
  const payment = await Payment.findById(id);
  if (!payment) throw new Error("Payment not found");

  if (!["paid", "failed", "pending"].includes(status)) {
    throw new Error("Invalid status");
  }

  payment.status = status;
  payment.verified = status === "paid";
  await payment.save();

  if (payment.verified) {
    const exists = await Subscription.findOne({ paymentId: payment._id }).lean();
    if (!exists) await createSubscriptionForPayment(payment);
  }

  return payment;
}

export async function checkEsewaStatus({
  total_amount,
  transaction_uuid,
  product_code = MERCHANT_CODE,
}) {
  const url = new URL(ESEWA_STATUS_URL_BASE);
  url.searchParams.set("product_code", product_code);
  url.searchParams.set("total_amount", String(total_amount));
  url.searchParams.set("transaction_uuid", transaction_uuid);

  const { data } = await axios.get(url.toString(), { timeout: 15000 });
  return data;
}

/* ------------------------------ Khalti ------------------------------ */

// 1) Create local payment row and call Khalti /epayment/initiate/
export async function createKhaltiPaymentAndInitiate({ user, productId }) {
  const product = await Product.findById(productId).lean();
  if (!product) throw new Error("Product not found");

  const amt = Number(product.priceNpr ?? 0);     // rupees
  const amountPaisa = amt * 100;                 // Khalti expects paisa
  const pid = `KHALTI-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  // Create pending local payment
  const payment = await Payment.create({
    userId: user.id,
    userEmail: user.email,
    productId: product._id,
    productName: product.name,

    gateway: "Khalti",
    pid,                   // purchase_order_id
    amt, tAmt: amt,        // keep consistency with your model
    txAmt: 0, psc: 0, pdc: 0,
    amountPaisa,

    status: "pending",
    verified: false,
  });

  // Build Khalti initiate payload
  const payload = {
    return_url: `${BASE_URL}/api/payments/khalti/return`,
    website_url: FRONTEND_URL,
    amount: amountPaisa,
    purchase_order_id: pid,
    purchase_order_name: product.name,
    customer_info: {
      name: user.email?.split("@")[0] || "Customer",
      email: user.email,
      phone: "9800000000", // optional, pass real phone if you collect it
    },
    // You may pass breakdown/details if you want:
    // amount_breakdown: [{ label: "Price", amount: amountPaisa }],
    // product_details: [{ identity: String(product._id), name: product.name, total_price: amountPaisa, quantity: 1, unit_price: amountPaisa }],
  };

  // Call Khalti
  const resp = await khaltiInitiate(payload); // { pidx, payment_url, ... }

  // Save pidx
  await Payment.updateOne({ _id: payment._id }, { $set: { pidx: resp.pidx } });

  return { payment: { ...payment.toObject(), pidx: resp.pidx }, product, paymentUrl: resp.payment_url };
}

// 2) Lookup by pidx and finalize (mark paid + create subscription OR fail)
export async function khaltiFinalizeByLookup(pidx) {
  const status = await khaltiLookup(pidx);
  // status: { pidx, total_amount, status, transaction_id, fee, refunded }

  const payment = await Payment.findOne({ pidx });
  if (!payment) throw new Error("Payment not found for pidx");

  // Only "Completed" is success
  if (status.status === "Completed") {
    payment.status = "paid";
    payment.verified = true;
    payment.transactionId = status.transaction_id || null;
    payment.raw = { ...(payment.raw || {}), khaltiLookup: status };
    await payment.save();

    // provision subscription if not yet
    const exists = await Subscription.findOne({ paymentId: payment._id }).lean();
    if (!exists) await createSubscriptionForPayment(payment);

    return { ok: true, payment, status };
  }

  // All other states → treat as failed (per docs)
  payment.status = "failed";
  payment.verified = false;
  payment.raw = { ...(payment.raw || {}), khaltiLookup: status };
  await payment.save();

  return { ok: false, payment, status };
}

/* ------------------------------ Admin lists ------------------------------ */

export async function listPayments() {
  return Payment.find().sort({ createdAt: -1 }).lean();
}

export async function listSubscriptions() {
  return Subscription.find().sort({ createdAt: -1 }).lean();
}
