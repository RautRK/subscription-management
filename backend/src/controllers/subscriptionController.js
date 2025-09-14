import {
  findSubscriptionsByUserId,
  listAllSubscriptions,
} from "../services/subscriptionService.js";

export async function getMySubscriptions(req, res) {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const subs = await findSubscriptionsByUserId(userId);
    return res.json(subs);
  } catch (err) {
    console.error("getMySubscriptions:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function adminGetAllSubscriptions(_req, res) {
  try {
    const subs = await listAllSubscriptions();
    return res.json(subs);
  } catch (err) {
    console.error("adminGetAllSubscriptions:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}
