const crypto = require("crypto");
const { csrfSecret, isProduction } = require("../config/env");

const COOKIE = "ft_csrf";
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function signature(value) {
  return crypto.createHmac("sha256", csrfSecret).update(value).digest("hex");
}

function createToken() {
  const nonce = crypto.randomBytes(32).toString("hex");
  return nonce + "." + signature(nonce);
}

function validToken(value) {
  if (typeof value !== "string") return false;
  const [nonce, mac] = value.split(".");
  if (!nonce || !mac) return false;
  const expected = signature(nonce);
  return mac.length === expected.length && crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected));
}

function setCsrfCookie(res, token = createToken()) {
  res.cookie(COOKIE, token, {
    httpOnly: false,
    sameSite: isProduction ? "strict" : "lax",
    secure: isProduction,
    path: "/"
  });
  return token;
}

function csrfToken(req, res) {
  const token = validToken(req.cookies?.[COOKIE]) ? req.cookies[COOKIE] : setCsrfCookie(res);
  res.json({ data: { token } });
}

function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();
  const cookieToken = req.cookies?.[COOKIE];
  const headerToken = req.get("x-csrf-token");
  if (!validToken(cookieToken) || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ error: { code: "CSRF_INVALID", message: "A valid CSRF token is required." } });
  }
  next();
}

module.exports = { csrfProtection, csrfToken, setCsrfCookie };
