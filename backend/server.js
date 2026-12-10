
const http = require("http");
const { Server } = require("socket.io");
const { createApp } = require("./app");
const { port, frontendOrigins, mongoUri } = require("./config/env");
const { connectDatabase, disconnectDatabase, safeMongoError } = require("./config/db");
const { attachSocket } = require("./socket");
const { originAllowed } = require("./services/socket-origin");
const { startAccountDeletionImageCleanupWorker } = require("./services/account-deletion-image-cleanup");
const { ensureNotificationIndexes } = require("./services/notifications");
const { migrateActivityTombstones } = require("./services/account-deletion");
const { migrateDirectChatPairKeys } = require("./services/direct-chat-migration");

async function start() {
  const app = createApp();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: (origin, callback) =>
        callback(null, originAllowed(origin, frontendOrigins)),
      credentials: true
    },
    allowRequest: (request, callback) =>
      callback(null, originAllowed(request.headers.origin, frontendOrigins))
  });

  app.set("io", io);
  attachSocket(io, app);

  const connected = await connectDatabase(mongoUri);

  if (!connected) {
    console.warn(
      "MongoDB is not connected. Health checks work, but data routes return 503."
    );
  }
  if (connected) {
    await ensureNotificationIndexes();
    const migratedActivities = await migrateActivityTombstones();
    if (migratedActivities) {
      console.info(`[Activity migration] Repaired ${migratedActivities} deleted activity tombstone(s).`);
    }
    
    await migrateDirectChatPairKeys();
   
  }

  const stopImageCleanupWorker = startAccountDeletionImageCleanupWorker();

  server.listen(port, () => {
    console.log(`FeelTok backend listening on http://localhost:${port}`);
  });

  return { app, server, io, stopImageCleanupWorker };
}

async function shutdown(signal, io, stopImageCleanupWorker) {
  console.log(`[Server] ${signal} received. Shutting down...`);

  await stopImageCleanupWorker();
  try {
    await new Promise((resolve) => io.close(resolve));
    await disconnectDatabase();
    console.log("[Server] MongoDB disconnected. Shutdown complete.");
  } catch (error) {
    console.error(`[Server] Shutdown failed (${error?.name || "Error"}).`);
    process.exitCode = 1;
  }
}

if (require.main === module) {
  start()
    .then(({ io, stopImageCleanupWorker }) => {
      process.once("SIGINT", () => void shutdown("SIGINT", io, stopImageCleanupWorker));
      process.once("SIGTERM", () => void shutdown("SIGTERM", io, stopImageCleanupWorker));
    })
    .catch((error) => {
      console.error(
        `[Server] Startup failed (${error?.name || "Error"}): ${safeMongoError(error, mongoUri)}`
      );
      process.exitCode = 1;
    });
}

module.exports = { start };
