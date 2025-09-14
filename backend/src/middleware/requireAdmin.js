// middleware/requireAdmin.js

/**
 * Require role: admin or superadmin
 * - Call after requireAuth (so req.user is populated)
 */
export function requireAdmin(req, res, next) {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  if (user.role !== "admin" && user.role !== "superadmin") {
    return res.status(403).json({ message: "Forbidden: Admins only" });
  }
  next();
}
