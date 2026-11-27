function connectFeelSocket(token) {
  if (typeof window === "undefined") return null;
  const io = window.io;
  if (!io) return null;
  return io({ withCredentials: true, auth: token ? { token } : void 0, transports: ["websocket", "polling"], reconnection: true, timeout: 2e3 });
}
export {
  connectFeelSocket
};
