import User from "../models/User.js";
import { StatusError } from "../middleware/error.js";

export async function getMe(userId) {
  const user = await User.findById(userId).lean();
  if (!user) throw new StatusError(404, "User not found");
  return { id: user._id, email: user.email, role: user.role, isVerified: user.isVerified };
}
