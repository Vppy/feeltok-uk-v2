// Error codes that are safe to expose to API clients. Anything else is mapped
// to a generic code so driver/network internals never leak.
const PUBLIC_CODES = new Set([
  "VALIDATION_ERROR",
  "UPLOAD_INVALID",
  "CONFLICT",
  "REQUEST_ERROR",
  "DATABASE_UNAVAILABLE",
  "CORS_ORIGIN_NOT_ALLOWED",
  "INVITE_CLAIM_FAILED",
  "ACCOUNT_DELETION_TRANSACTION_UNSUPPORTED",
  "IMAGE_CLEANUP_LEASE_LOST"
]);

function notFound(req, res) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found." } });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = Number(error.statusCode || error.status || (error.name === "ValidationError" || error.name === "CastError" || error.name === "MulterError" ? 422 : error.code === 11000 ? 409 : 500));
  const derivedCode = error.name === "ValidationError" || error.name === "CastError"
    ? "VALIDATION_ERROR"
    : error.name === "MulterError"
      ? "UPLOAD_INVALID"
      : error.code === 11000
        ? "CONFLICT"
        : status >= 500
          ? "INTERNAL_ERROR"
          : "REQUEST_ERROR";
  const code = PUBLIC_CODES.has(error.code) ? error.code : derivedCode;
  if (process.env.NODE_ENV !== "test") {
    console.error(JSON.stringify({
      level: "error",
      requestId: req.requestId || null,
      code,
      status,
      method: req.method,
      path: req.originalUrl,
      error: error.message,
      stack: process.env.NODE_ENV === "production" ? undefined : error.stack
    }));
  }
  const message = status >= 500 ? "Something went wrong." : error.name === "ValidationError" ? "The submitted data is invalid." : error.name === "CastError" ? "One or more identifiers are invalid." : error.name === "MulterError" ? "The uploaded file is invalid or too large." : error.code === 11000 ? "A record with those details already exists." : error.message;
  const payload = { code, message };
  if (Array.isArray(error.details) && error.details.length) payload.details = error.details;
  res.status(status).json({ error: payload });
}

module.exports = { PUBLIC_CODES, notFound, errorHandler };
