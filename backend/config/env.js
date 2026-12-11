const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../../.env"),
  override: true
});
const crypto = require("crypto");

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";
const isAutomatedTest = nodeEnv === "test" || process.argv.includes("--test");
const configuredTrustProxy = process.env.TRUST_PROXY;
const trustProxy = configuredTrustProxy === "true" ? 1 : configuredTrustProxy === "false" || !configuredTrustProxy ? 0 : Number(configuredTrustProxy);
const sessionDays = Math.max(1, Number(process.env.SESSION_DAYS || 30) || 30);
const sameSite = ["strict", "lax", "none"].includes(String(process.env.COOKIE_SAME_SITE || "").toLowerCase())
  ? String(process.env.COOKIE_SAME_SITE).toLowerCase()
  : isProduction ? "strict" : "lax";
const frontendOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((value) => value.trim().replace(/\/+$/, ""))
  .filter(Boolean);

const validSecret = (value) => Boolean(value && value.length >= 32 && !/^replace-with/i.test(value));

if (isProduction && !validSecret(process.env.JWT_SECRET)) {
  throw new Error("JWT_SECRET must be at least 32 characters in production.");
}

if (isProduction && !validSecret(process.env.CSRF_SECRET)) {
  throw new Error("CSRF_SECRET must be at least 32 characters in production.");
}

const jwtSecret = process.env.JWT_SECRET || crypto.randomBytes(32).toString("hex");
const csrfSecret = process.env.CSRF_SECRET || crypto.randomBytes(32).toString("hex");

if (!isProduction && !isAutomatedTest && (!validSecret(process.env.JWT_SECRET) || !validSecret(process.env.CSRF_SECRET))) {
  console.warn("JWT_SECRET/CSRF_SECRET are not configured; development secrets are ephemeral and all sessions will reset when the process restarts.");
}

module.exports = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT || 4000),
  trustProxy: Number.isFinite(trustProxy) && trustProxy >= 0 ? trustProxy : 0,
  mongoUri: process.env.MONGODB_URI || "",
  frontendOrigins,
  jwtSecret,
  csrfSecret,
  sameSite,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || sessionDays + "d",
  sessionDays,
  emailFrom: process.env.EMAIL_FROM || "",
  smtpUrl: process.env.SMTP_URL || ""
};
