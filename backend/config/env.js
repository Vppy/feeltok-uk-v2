require("dotenv").config();
const crypto = require("crypto");

const isProduction = process.env.NODE_ENV === "production";
const configuredTrustProxy = process.env.TRUST_PROXY;
const trustProxy = configuredTrustProxy === "true" ? 1 : configuredTrustProxy === "false" || !configuredTrustProxy ? 0 : Number(configuredTrustProxy);
const sessionDays = Math.max(1, Number(process.env.SESSION_DAYS || 30) || 30);
const frontendOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((value) => value.trim().replace(/\/+$/, ""))
  .filter(Boolean);

if (isProduction && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error("JWT_SECRET must be at least 32 characters in production.");
}

if (isProduction && (!process.env.CSRF_SECRET || process.env.CSRF_SECRET.length < 32)) {
  throw new Error("CSRF_SECRET must be at least 32 characters in production.");
}

const jwtSecret = process.env.JWT_SECRET || crypto.randomBytes(32).toString("hex");
const csrfSecret = process.env.CSRF_SECRET || crypto.randomBytes(32).toString("hex");

module.exports = {
  nodeEnv: process.env.NODE_ENV || "development",
  isProduction,
  port: Number(process.env.PORT || 4000),
  trustProxy: Number.isFinite(trustProxy) && trustProxy >= 0 ? trustProxy : 0,
  mongoUri: process.env.MONGODB_URI || "",
  frontendOrigins,
  jwtSecret,
  csrfSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || sessionDays + "d",
  sessionDays,
  emailFrom: process.env.EMAIL_FROM || "",
  smtpUrl: process.env.SMTP_URL || ""
};
