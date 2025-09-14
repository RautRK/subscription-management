// middleware/security.js
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { ENV } from "../config/env.js";

export function applySecurity(app) {
  app.set("trust proxy", 1);

  app.use(
    helmet({
      // CRITICAL: allow opener so popup can postMessage back
      crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
      // Avoid COEP which also breaks window.opener
      crossOriginEmbedderPolicy: false,
      // If you also set a CSP elsewhere, disable Helmet CSP here:
      // contentSecurityPolicy: false,
    })
  );

  app.use(
    cors({
      origin: ENV.CORS_ORIGIN?.split(",").map(s => s.trim()) || ["http://localhost:3000"],
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "x-dev-key"],
    })
  );

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  });
  // match your actual mount:
  app.use("/api/auth", authLimiter);
}
