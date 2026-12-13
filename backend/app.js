const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const crypto = require("crypto");
const { frontendOrigins, trustProxy } = require("./config/env");
const { databaseStatus, requireDatabase } = require("./config/db");
const { csrfProtection } = require("./middleware/csrf");
const { notFound, errorHandler } = require("./middleware/errors");

function createApp() {
  const app = express();
  const connectSources = ["'self'", ...frontendOrigins.map((origin) => origin.replace(/\/$/, ""))];

  app.set("trust proxy", trustProxy);
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        connectSrc: connectSources.concat(["ws:", "wss:"]),
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"]
      }
    },
    crossOriginResourcePolicy: { policy: "cross-origin" }
  }));
  app.use(cors({ origin: (origin, callback) => {
    if (!origin || frontendOrigins.includes(origin)) return callback(null, true);
    const error = new Error("CORS origin is not allowed.");
    error.statusCode = 403;
    error.code = "CORS_ORIGIN_NOT_ALLOWED";
    return callback(error);
  }, credentials: true }));
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false, limit: "1mb" }));
  app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: "draft-8", legacyHeaders: false }));
  app.use((req, res, next) => {
    const supplied = req.get("x-request-id");
    const requestId = supplied && /^[A-Za-z0-9._-]{1,80}$/.test(supplied) ? supplied : crypto.randomUUID();
    req.requestId = requestId;
    res.set("X-Request-ID", requestId);
    next();
  });
  app.use(csrfProtection);
  app.use((req, res, next) => {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method) || req.is("multipart/form-data")) return next();
    if (req.body === undefined) req.body = {};
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) return res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Request body must be an object." } });
    next();
  });

  app.get("/healthz", (req, res) => res.json({ ok: true, service: "feeltok-backend", uptime: process.uptime() }));
  app.get("/readyz", (req, res) => {
    const database = databaseStatus();
    const ready = database.state === "connected" && database.readyState === 1;
    res.status(ready ? 200 : 503).json({ ok: ready, database });
  });
  app.use("/api", (req, res, next) => {
    if (req.method === "GET" && req.originalUrl.split("?")[0] === "/api/auth/csrf") {
      return next();
    }
    return requireDatabase(req, res, next);
  });

  app.use("/api/auth", require("./routes/auth"));
  app.use("/api/users", require("./routes/users"));
  app.use("/api/moods", require("./routes/moods"));
  app.use("/api/mindfulness", require("./routes/mindfulness"));
  app.use("/api/activities", require("./routes/activities"));
  app.use("/api/stories", require("./routes/stories"));



  app.use("/api/notifications", require("./routes/notifications"));
  app.use("/api/invites", require("./routes/invites"));
  app.use("/api/chats", require("./routes/chats"));
  app.use("/api/admin", require("./routes/admin"));
  const uploads = require("./routes/uploads");
  app.use("/api/uploads", uploads.router);
  app.use("/uploads", uploads.downloadRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
