// Per-account password guessing protection. This complements the IP based
// express-rate-limit middleware: an attacker spreading attempts across many
// addresses still gets locked out for the targeted account.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const attempts = new Map();

function keyFor(email) {
  return String(email || "").trim().toLowerCase();
}

function status(email) {
  const key = keyFor(email);
  if (!key) return { locked: false, retryAfterMs: 0 };
  const state = attempts.get(key);
  if (!state) return { locked: false, retryAfterMs: 0 };
  const now = Date.now();
  if (state.lockedUntil > now) return { locked: true, retryAfterMs: state.lockedUntil - now };
  if (now - state.firstAt > WINDOW_MS) {
    attempts.delete(key);
    return { locked: false, retryAfterMs: 0 };
  }
  return { locked: false, retryAfterMs: 0 };
}

function recordFailure(email) {
  const key = keyFor(email);
  if (!key) return 0;
  const now = Date.now();
  let state = attempts.get(key);
  if (!state || now - state.firstAt > WINDOW_MS) {
    state = { count: 0, firstAt: now, lockedUntil: 0 };
    attempts.set(key, state);
  }
  state.count += 1;
  if (state.count >= MAX_FAILURES) {
    const over = state.count - MAX_FAILURES;
    state.lockedUntil = now + Math.min(WINDOW_MS * 4, WINDOW_MS * Math.pow(2, Math.min(over, 2)));
  }
  return Math.max(0, state.lockedUntil - now);
}

function clearFailures(email) {
  attempts.delete(keyFor(email));
}

module.exports = { MAX_FAILURES, WINDOW_MS, status, recordFailure, clearFailures };
