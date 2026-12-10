function originAllowed(origin, allowedOrigins) {
  if (!origin) return true;
  const origins = Array.isArray(allowedOrigins) ? allowedOrigins : [];
  return origins.includes(String(origin).trim().replace(/\/+$/, ""));
}

module.exports = { originAllowed };
