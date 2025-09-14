// middleware/requireAuth.js
import jwt from "jsonwebtoken";

/**
 * Require valid JWT access token
 * - Looks for "Authorization: Bearer <token>"
 * - Decodes and attaches { id, email, role } to req.user
 */
export function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers["authorization"];
    if (!authHeader) {
      return res.status(401).json({ message: "No token provided" });
    }

    const token = authHeader.split(" ")[1]; // Bearer <token>
    if (!token) {
      return res.status(401).json({ message: "Invalid auth header" });
    }

    const secret = process.env.JWT_SECRET || "changeme";
    const decoded = jwt.verify(token, secret);

    // Example payload: { id, email, role, iat, exp }
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
    };

    next();
  } catch (err) {
    console.error("requireAuth error:", err);
    return res.status(401).json({ message: "Unauthorized" });
  }
}
