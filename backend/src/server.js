
import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import http from "http";
import mongoose from "mongoose";
import passport from "./config/passport.js";

import authRoutes from "./routes/authRoute.js";
import userRoutes from "./routes/userRoute.js";
import productRoutes from "./routes/productRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import subscriptionRoutes from "./routes/subscriptionRoutes.js";

import { cspWithNonce } from "./middleware/csp.js";
import { ENV } from "./config/env.js";
import { connectMongo } from "./config/mongo.js";
import { applySecurity } from "./middleware/security.js";
import { notFound, errorHandler } from "./middleware/error.js";
import { createIo } from "./realtime/socket.js";
import { initAgenda } from "./jobs/agenda.js";
import reminderRoutes from "./routes/reminderRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

async function main() {
  await connectMongo();

  const isProd = ENV.NODE_ENV === "production";
  const app = express();

  app.set("trust proxy", true);
  applySecurity(app);
  app.use(express.json({ limit: "512kb" }));
  app.use(passport.initialize());

  app.use(cookieParser());

  // ---------- Static uploads ----------
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);

  const UPLOADS_DIR = path.resolve(process.cwd(), "Uploads");
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  app.use(
    "/uploads",
    (req, res, next) => {
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      next();
    },
    express.static(UPLOADS_DIR)
  );

  console.log(`Static uploads configured: ${UPLOADS_DIR}, baseUrl: ${ENV.BASE_URL}`);

  // Create the HTTP server and attach Socket.IO
  const server = http.createServer(app);
  const io = createIo(server);
  app.use((req, _res, next) => {
    req.io = io; // Makes io available in controllers
    next();
  });

  // ---------- Routes ----------
  app.use("/api/products", productRoutes);
  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/subscriptions", subscriptionRoutes);
  app.use("/api/payments/esewa/redirect", cspWithNonce);
  app.use("/api/payments", paymentRoutes);
  app.use("/reminders", reminderRoutes);
  app.use("/notifications", notificationRoutes);

  app.get("/favicon.ico", (_req, res) => res.status(204).end());
  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.use(notFound);
  app.use(errorHandler);

  // Start jobs AFTER io exists
  await initAgenda(io);

  // Listen with the server, not app
  server.listen(ENV.PORT, () => {
    console.log(`Backend running at http://localhost:${ENV.PORT}`);
  });

  // Graceful shutdown (also closes sockets)
  const shutdown = async (signal) => {
    try {
      console.log(`${signal} received: closing server...`);
      await new Promise((resolve) => server.close(resolve));
      io.close(); // Stop accepting new connections & close existing
      await mongoose.disconnect().catch(() => {});
      console.log("Server closed cleanly.");
      process.exit(0);
    } catch (e) {
      console.error("Error during shutdown:", e);
      process.exit(1);
    }
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}


main().catch((e) => {
  console.error("Fatal:", e);
  process.exit(1);
});