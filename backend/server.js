const http = require("http");
const { Server } = require("socket.io");
const { createApp } = require("./app");
const { port, frontendOrigins, mongoUri } = require("./config/env");
const { connectDatabase } = require("./config/db");
const { attachSocket } = require("./socket");
const { originAllowed } = require("./services/socket-origin");

async function start() {
  const app = createApp();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: (origin, callback) => callback(null, originAllowed(origin, frontendOrigins)), credentials: true },
    allowRequest: (request, callback) => callback(null, originAllowed(request.headers.origin, frontendOrigins))
  });
  app.set("io", io);
  attachSocket(io, app);
  const connected = await connectDatabase(mongoUri);
  if (!connected) console.warn("MongoDB is not connected. Health checks work, but data routes return 503.");
  server.listen(port, () => console.log(`FeelTok backend listening on http://localhost:${port}`));
  return { app, server, io };
}

if (require.main === module) start().catch((error) => { console.error(error); process.exitCode = 1; });

module.exports = { start };
