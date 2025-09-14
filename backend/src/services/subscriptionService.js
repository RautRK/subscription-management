import Subscription from "../models/Subscription.js";

/** Return subscriptions for a specific user */
export async function findSubscriptionsByUserId(userId) {
  return Subscription.find({ userId }).sort({ startDate: -1 }).lean();
}

/** Admin: list all subscriptions */
export async function listAllSubscriptions() {
  return Subscription.find().sort({ createdAt: -1 }).lean();
}
