// src/realtime/socket.js
import { Server } from "socket.io";

export function createIo(httpServer) {
  const allowed = [
    process.env.CORS_ORIGIN || "http://localhost:3000",
    // add LAN or prod domains if you use them:
    // "http://192.168.1.79:3000",
    // "https://your-frontend.com",
  ];

  const io = new Server(httpServer, {
    path: "/socket.io", // keep default explicit
    cors: {
      origin: allowed,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    socket.on("auth:join", ({ userId }) => {
      if (userId) socket.join(`user:${userId}`);
    });
  });

  // Helpful debug if something still blocks the engine
  io.engine.on("connection_error", (err) => {
    console.error("[io connection_error]", {
      code: err.code,
      message: err.message,
      headers: err.req?.headers,
    });
  });

  return io;
}
