const mongoose = require("mongoose");

let connectionState = "disconnected";
let lastError = null;
let connectionAttempt = null;
let connectionEventsBound = false;

function bindConnectionEvents() {
  if (connectionEventsBound) return;
  connectionEventsBound = true;
  mongoose.connection.on("connected", () => { connectionState = "connected"; lastError = null; });
  mongoose.connection.on("disconnected", () => { if (connectionState === "connected") connectionState = "disconnected"; });
  mongoose.connection.on("error", (error) => { lastError = error; if (connectionState === "connected") connectionState = "error"; });
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function connectDatabase(uri, options = {}) {
  if (!uri) {
    connectionState = "unconfigured";
    return false;
  }
  if (connectionState === "connected") return true;
  if (connectionAttempt) return connectionAttempt;
  bindConnectionEvents();
  const maxAttempts = Math.min(5, Math.max(1, Number(options.maxAttempts || 3)));
  const baseDelayMs = Math.min(2000, Math.max(50, Number(options.baseDelayMs || 250)));
  const serverSelectionTimeoutMS = Math.min(5000, Math.max(500, Number(options.serverSelectionTimeoutMS || 2000)));
  connectionAttempt = (async () => {
    connectionState = "connecting";
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        await mongoose.connect(uri, { serverSelectionTimeoutMS });
        connectionState = "connected";
        lastError = null;
        return true;
      } catch (error) {
        connectionState = "error";
        lastError = error;
        if (attempt < maxAttempts) await delay(Math.min(2000, baseDelayMs * (2 ** (attempt - 1))));
      }
    }
    // Keep the URI and credentials out of logs while exposing the cause locally.
    const safeMessage = String(lastError?.message || "Unknown error").replace(uri, "[redacted-mongodb-uri]").replace(/mongodb(?:\+srv)?:\/\/\S+/gi, "mongodb://[redacted-mongodb-uri]");
    console.error(`MongoDB connection failed after ${maxAttempts} attempts (${lastError?.name || "Error"}): ${safeMessage}`);
    return false;
  })();
  try { return await connectionAttempt; } finally { connectionAttempt = null; }
}

async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  connectionState = "disconnected";
}

function databaseStatus() {
  return { state: connectionState, readyState: mongoose.connection.readyState, error: lastError ? "Database connection unavailable." : null };
}

function requireDatabase(req, res, next) {
  if (mongoose.connection.readyState === 1) return next();
  return res.status(503).json({
    error: { code: "DATABASE_UNAVAILABLE", message: "The shared MongoDB database is not connected." }
  });
}

module.exports = { connectDatabase, disconnectDatabase, databaseStatus, requireDatabase };
