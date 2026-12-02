const SecurityEvent = require("../../models/SecurityEvent");

function requestMeta(req) {
  return {
    ipAddress: req.ip || req.socket?.remoteAddress || "",
    userAgent: req.get("user-agent") || ""
  };
}

function deviceInfo(userAgent) {
  const value = userAgent || "";
  const browser = /Edg\//.test(value) ? "Edge" : /Chrome\//.test(value) ? "Chrome" : /Firefox\//.test(value) ? "Firefox" : /Safari\//.test(value) ? "Safari" : "Unknown browser";
  const operatingSystem = /Mac OS X/.test(value) ? "macOS" : /Windows/.test(value) ? "Windows" : /Android/.test(value) ? "Android" : /iPhone|iPad/.test(value) ? "iOS" : /Linux/.test(value) ? "Linux" : "Unknown OS";
  return { browser, operatingSystem };
}

async function recordSecurityEvent({ user, type, session = null, req, metadata = {} }) {
  const meta = requestMeta(req);
  return SecurityEvent.create({ user, type, session, ...meta, metadata });
}

module.exports = { requestMeta, deviceInfo, recordSecurityEvent };
