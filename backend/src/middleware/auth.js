import jwt from "jsonwebtoken";
import { StatusError } from "./error.js";
import { Roles } from "../constants/roles.js";

export function authenticate(req, _res, next) {
  const hdr = req.headers.authorization || "";
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : null;
  if (!token) return next(new StatusError(401, "Missing access token"));

  try {
    const payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    // Normalize shape to always expose id/email/role
    req.user = {
      id: payload.id || payload.sub,     // <-- important
      email: payload.email,
      role: payload.role,
      // keep raw fields if you want:
      sub: payload.sub,
      iat: payload.iat,
      exp: payload.exp,
    };
    next();
  } catch (_e) {
    next(new StatusError(401, "Invalid or expired access token"));
  }
}

export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) return next(new StatusError(401, "Unauthorized"));
    const ok = allowedRoles.length === 0 || allowedRoles.includes(req.user.role);
    if (!ok) return next(new StatusError(403, "Forbidden"));
    next();
  };
}

export const requireAdmin = authorize(Roles.ADMIN, Roles.SUPERADMIN);
