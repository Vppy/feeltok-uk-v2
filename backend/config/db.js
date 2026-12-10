const mongoose = require("mongoose");

let connectionState = "disconnected";
let lastError = null;
let connectionAttempt = null;
let connectionEventsBound = false;
let activeUri = "";

function safeMongoError(error, uri = activeUri) {
  let message = String(error?.message || "Unknown error");

  if (uri) message = message.replace(uri, "[redacted-mongodb-uri]");

  return message
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, "[redacted-mongodb-uri]")
    .replace(/\b(password|passwd|pwd)\s*[:=]\s*[^,\s]+/gi, "$1=[redacted]");
}

function bindConnectionEvents() {
  if (connectionEventsBound) return;
  connectionEventsBound = true;

  mongoose.connection.on("connected", () => {
    connectionState = "connected";
    lastError = null;
    console.info("[MongoDB] Connected.");
  });

  mongoose.connection.on("disconnected", () => {
    connectionState = "disconnected";
    console.warn("[MongoDB] Disconnected.");
  });

  mongoose.connection.on("error", (error) => {
    lastError = error;
    connectionState = "error";
    console.error(
      `[MongoDB] Connection error (${error?.name || "Error"}): ${safeMongoError(error)}`
    );
  });
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function boundedNumber(value, fallback, minimum, maximum, integer = false) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  const bounded = Math.min(maximum, Math.max(minimum, parsed));
  return integer ? Math.floor(bounded) : bounded;
}

async function connectDatabase(uri, options = {}) {
  if (mongoose.connection.readyState === 1) {
    connectionState = "connected";
    return true;
  }
  if (!uri) {
    connectionState = "unconfigured";
    return false;
  }
  if (connectionAttempt) return connectionAttempt;

  activeUri = uri;
  bindConnectionEvents();
  const maxAttempts = boundedNumber(options.maxAttempts, 3, 1, 5, true);
  const baseDelayMs = boundedNumber(options.baseDelayMs, 250, 50, 2000);
  const serverSelectionTimeoutMS = boundedNumber(
    options.serverSelectionTimeoutMS,
    2000,
    500,
    5000
  );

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
        const safeMessage = safeMongoError(error, uri);

        if (attempt < maxAttempts) {
          const retryDelay = Math.min(2000, baseDelayMs * (2 ** (attempt - 1)));
          console.warn(
            `[MongoDB] Connection attempt ${attempt}/${maxAttempts} failed. Retrying in ${retryDelay}ms. ${safeMessage}`
          );
          await delay(retryDelay);
        } else {
          console.error(
            `[MongoDB] Connection failed after ${maxAttempts} attempts (${error?.name || "Error"}): ${safeMessage}`
          );
        }
      }
    }

    return false;
  })();

  try {
    return await connectionAttempt;
  } finally {
    connectionAttempt = null;
  }
}

async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  connectionState = "disconnected";
}

function databaseStatus() {
  return {
    state: connectionState,
    readyState: mongoose.connection.readyState,
    error: lastError ? "Database connection unavailable." : null
  };
}

function requireDatabase(req, res, next) {
  if (mongoose.connection.readyState === 1) return next();
  return res.status(503).json({
    error: {
      code: "DATABASE_UNAVAILABLE",
      message: "The shared MongoDB database is not connected."
    }
  });
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
  databaseStatus,
  requireDatabase,
  safeMongoError
};
