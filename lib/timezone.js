const DEFAULT_TIMEZONE = "Asia/Kolkata";

function isValidIanaTimezone(value) {
  if (typeof value !== "string" || value.length === 0 || value.length > 100) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format(new Date(0));
    return true;
  } catch {
    return false;
  }
}

module.exports = { DEFAULT_TIMEZONE, isValidIanaTimezone };
