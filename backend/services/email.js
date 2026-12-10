const nodemailer = require("nodemailer");
const { emailFrom, smtpUrl, frontendOrigins } = require("../config/env");

let transport = null;

function emailConfigured() {
  return Boolean(smtpUrl);
}

function getTransport() {
  if (!transport) transport = nodemailer.createTransport(smtpUrl);
  return transport;
}

function appUrl(path = "/") {
  const base = (frontendOrigins[0] || "http://localhost:3000").replace(/\/+$/, "");
  return base + (path.startsWith("/") ? path : "/" + path);
}

async function sendEmail({ to, subject, text, html }) {
  if (!emailConfigured()) {
    const error = new Error("Email delivery is not configured.");
    error.code = "EMAIL_SERVICE_UNAVAILABLE";
    error.statusCode = 503;
    throw error;
  }
  const from = emailFrom || "FeelTok <no-reply@feeltok.local>";
  return getTransport().sendMail({ from, to, subject, text, html });
}

module.exports = { emailConfigured, appUrl, sendEmail };
