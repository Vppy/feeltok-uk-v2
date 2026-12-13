import { io } from "https://esm.sh/socket.io-client@4.8.1";

function connectFeelSocket() {
  if (typeof window === "undefined") return null;
  const apiBase = globalThis.__FEELTOK_API_BASE__ ||
    (typeof document !== "undefined" ? document.querySelector('meta[name="feeltok-api-base"]')?.getAttribute("content") : "") ||
    (typeof location !== "undefined" && !["localhost", "127.0.0.1", "::1"].includes(location.hostname) ? location.origin + "/api" : "http://localhost:4000/api");
  const origin = apiBase.replace(/\/api\/?$/, "");
  return io(origin, { withCredentials: true, transports: ["websocket", "polling"], reconnection: true, timeout: 2e3 });
}

export { connectFeelSocket };
