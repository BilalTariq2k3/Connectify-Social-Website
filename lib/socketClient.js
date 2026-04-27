"use client";

import { io } from "socket.io-client";

let socketInstance = null;

export function getSocket() {
  if (typeof window === "undefined") return null;

  if (!socketInstance) {
    socketInstance = io({
      path: "/socket.io",
      transports: ["websocket", "polling"],
    });
  }

  return socketInstance;
}
