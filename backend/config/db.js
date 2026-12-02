const mongoose = require("mongoose");

let connectionState = "disconnected";
let lastError = null;

async function connectDatabase(uri) {
  if (!uri) {
    connectionState = "unconfigured";
    return false;
  }
  if (connectionState === "connected") return true;
  try {
    connectionState = "connecting";
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    connectionState = "connected";
    lastError = null;
    return true;
  } catch (error) {
    connectionState = "error";
    lastError = error;
    // Keep the URI and credentials out of logs while exposing the cause locally.
    console.error(`MongoDB connection failed (${error.name || "Error"}): ${error.message}`);
    return false;
  }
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
