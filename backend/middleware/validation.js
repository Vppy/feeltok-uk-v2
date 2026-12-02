function validationError(message, details = []) {
  const error = new Error(message);
  error.statusCode = 422;
  error.code = "VALIDATION_ERROR";
  error.details = details;
  return error;
}

function plainObject(value, field = "Request body") {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw validationError(field + " must be an object.");
  return value;
}

function requireString(value, field, options = {}) {
  if (typeof value !== "string" || !value.trim()) throw validationError(field + " is required.");
  const result = value.trim();
  if (options.max && result.length > options.max) throw validationError(field + " is too long.");
  if (options.min && result.length < options.min) throw validationError(field + " is too short.");
  return result;
}

function optionalString(value, field, options = {}) {
  if (value === undefined || value === null || value === "") return undefined;
  return requireString(value, field, options);
}

function email(value) {
  const result = requireString(value, "Email", { max: 254 }).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(result)) throw validationError("Enter a valid email address.");
  return result;
}

function passwordValue(value, field = "Password") {
  const result = requireString(value, field, { min: 8, max: 200 });
  if (Buffer.byteLength(result, "utf8") > 72) throw validationError(field + " must be 72 bytes or fewer.");
  return result;
}

function objectId(value, field = "id") {
  const mongoose = require("mongoose");
  if (!mongoose.isValidObjectId(value)) throw validationError(field + " is invalid.");
  return value;
}

function enumValue(value, field, allowed) {
  if (!allowed.includes(value)) throw validationError(field + " is invalid.");
  return value;
}

function booleanValue(value, field) {
  if (typeof value !== "boolean") throw validationError(field + " must be true or false.");
  return value;
}

function dateValue(value, field) {
  const result = new Date(value);
  if (Number.isNaN(result.getTime())) throw validationError(field + " is invalid.");
  return result;
}

function pagination(query) {
  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);
  return { limit, cursor: query.cursor || null };
}

module.exports = { validationError, plainObject, requireString, optionalString, email, passwordValue, objectId, enumValue, booleanValue, dateValue, pagination };
