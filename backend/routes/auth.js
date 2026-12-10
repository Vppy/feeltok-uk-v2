const express = require("express");
const rateLimit = require("express-rate-limit");
const mongoose = require("mongoose");
const User = require("../../models/User");
const Invite = require("../../models/Invite");
const { requireDatabase } = require("../config/db");
const { csrfToken, setCsrfCookie } = require("../middleware/csrf");
const { authenticate, publicUser } = require("../middleware/auth");
const { email, passwordValue, requireString } = require("../middleware/validation");
const { createSession, findUserWithPassword, hashPassword, verifyPassword, hashOpaqueToken, revokeAllSessions, clearSessionCookie } = require("../services/auth");
const loginThrottle = require("../services/login-throttle");
const { recordSecurityEvent } = require("../services/security");
const { smtpUrl } = require("../config/env");

const router = express.Router();
const authRateLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-8", legacyHeaders: false });

function transactionUnsupported(error) {
  return error.code === 20 || /transactions? (?:are|is) not supported|transaction numbers are only allowed|does not support transactions/i.test(String(error.message || ""));
}

async function createUserWithInvite(userData, invite, inviteToken) {
  const session = await mongoose.startSession();
  let user;

  try {
    await session.withTransaction(async () => {
      const [createdUser] = await User.create(
        [{ ...userData, inviteId: invite._id }],
        { session }
      );
      user = createdUser;
      const now = new Date();
      const claimed = await Invite.findOneAndUpdate(
        {
          _id: invite._id,
          code: inviteToken,
          status: "pending",
          expiresAt: { $gt: now },
          email: invite.email ?? null
        },
        {
          $set: {
            status: "used",
            usedBy: user._id,
            usedAt: now
          }
        },
        { new: true, session }
      );

      if (!claimed) {
        const error = new Error("Invitation became unavailable before it could be claimed.");
        error.code = "INVITE_CLAIM_FAILED";
        throw error;
      }
    });
  } finally {
    await session.endSession();
  }

  return user;
}

router.get("/csrf", csrfToken);


router.post("/register", authRateLimit, requireDatabase, async (req, res) => {
  const name = requireString(req.body.name, "Name", { min: 2, max: 80 });
  const address = email(req.body.email);
  const password = passwordValue(req.body.password);

  const inviteToken = req.body.inviteToken === undefined
    ? null
    : requireString(req.body.inviteToken, "Invite token", {
        min: 8,
        max: 80
      }).toUpperCase();

  const invite = inviteToken
    ? await Invite.findOne({
        code: inviteToken,
        status: "pending",
        expiresAt: { $gt: new Date() }
      })
    : null;

  if (inviteToken && !invite) {
    return res.status(400).json({
      error: {
        code: "INVITE_INVALID",
        message: "This invitation link is invalid, expired or has already been used."
      }
    });
  }

  if (invite?.email && invite.email.toLowerCase() !== address.toLowerCase()) {
    return res.status(403).json({
      error: {
        code: "INVITE_EMAIL_MISMATCH",
        message: "This invitation was issued to a different email address."
      }
    });
  }

  if (await User.exists({ email: address })) {
    return res.status(409).json({
      error: {
        code: "EMAIL_IN_USE",
        message: "An account already uses that email address."
      }
    });
  }

  const userData = {
    name,
    email: address,
    story: typeof req.body.story === "string"
      ? req.body.story.trim().slice(0, 180)
      : "",
    roles: ["Friend"],
    passwordHash: await hashPassword(password),
    inviteId: invite?._id || null
  };
  let user;
  try {
    user = invite
      ? await createUserWithInvite(userData, invite, inviteToken)
      : await User.create(userData);
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      return res.status(409).json({
        error: {
          code: "EMAIL_IN_USE",
          message: "An account already uses that email address."
        }
      });
    }
    if (error.code === "INVITE_CLAIM_FAILED") {
      return res.status(409).json({
        error: {
          code: "INVITE_INVALID",
          message: "This invitation link has already been used or expired."
        }
      });
    }
    if (invite && transactionUnsupported(error)) {
      return res.status(503).json({
        error: {
          code: "INVITE_REDEMPTION_UNAVAILABLE",
          message: "Invitation registration requires MongoDB transaction support. No account was created."
        }
      });
    }
    throw error;
  }

  const session = await createSession({ user, req, res });
  setCsrfCookie(res);

  await recordSecurityEvent({
    user,
    type: "login_success",
    session: session.session,
    req,
    metadata: { method: "register" }
  });

  res.status(201).json({
    data: {
      user: publicUser(user),
      session: {
        id: session.session._id,
        expiresAt: session.session.expiresAt
      }
    }
  });
});


router.post("/login", authRateLimit, requireDatabase, async (req, res) => {
  const address = email(req.body.email);
  const password = passwordValue(req.body.password);
  const throttle = loginThrottle.status(address);
  if (throttle.locked) {
    res.set("Retry-After", String(Math.ceil(throttle.retryAfterMs / 1000)));
    return res.status(429).json({ error: { code: "LOGIN_THROTTLED", message: "Too many failed attempts. Please try again later." } });
  }
  const user = await findUserWithPassword(address);
  const valid = await verifyPassword(password, user?.passwordHash);
  if (!valid) {
    loginThrottle.recordFailure(address);
    if (user) await recordSecurityEvent({ user, type: "login_failed", req, metadata: { method: "password" } });
    return res.status(401).json({ error: { code: "LOGIN_INVALID", message: "Email or password is incorrect." } });
  }
  if (user.deletedAt) return res.status(401).json({ error: { code: "ACCOUNT_DELETED", message: "This account is no longer available." } });
  if (user.deactivatedAt) {
    return res.status(403).json({ error: { code: "ACCOUNT_DEACTIVATED", message: "This account is deactivated. Reactivate it to sign in." } });
  }
  loginThrottle.clearFailures(address);
  const session = await createSession({ user, req, res });
  setCsrfCookie(res);
  await recordSecurityEvent({ user, type: "login_success", session: session.session, req, metadata: { method: "password" } });
  res.json({ data: { user: publicUser(user), session: { id: session.session._id, expiresAt: session.session.expiresAt } } });
});

router.post("/reactivate", authRateLimit, requireDatabase, async (req, res) => {
  const address = email(req.body.email);
  const password = passwordValue(req.body.password);
  const throttle = loginThrottle.status(address);
  if (throttle.locked) {
    res.set("Retry-After", String(Math.ceil(throttle.retryAfterMs / 1000)));
    return res.status(429).json({ error: { code: "LOGIN_THROTTLED", message: "Too many failed attempts. Please try again later." } });
  }
  const user = await findUserWithPassword(address);
  const valid = await verifyPassword(password, user?.passwordHash);
  if (!user || !valid || user.deletedAt) {
    loginThrottle.recordFailure(address);
    return res.status(401).json({ error: { code: "LOGIN_INVALID", message: "Email or password is incorrect." } });
  }
  loginThrottle.clearFailures(address);
  user.deactivatedAt = null;
  await user.save();
  const session = await createSession({ user, req, res });
  setCsrfCookie(res);
  await recordSecurityEvent({ user, type: "account_reactivated", session: session.session, req });
  res.json({ data: { user: publicUser(user) } });
});

router.get("/me", requireDatabase, authenticate, (req, res) => res.json({ data: { user: publicUser(req.auth.user) } }));

router.post("/logout", requireDatabase, authenticate, async (req, res) => {
  const { revokeSession } = require("../services/auth");
  await revokeSession(req.auth.session, "logout", req.app.get("io"));
  await recordSecurityEvent({ user: req.auth.user, type: "session_revoked", session: req.auth.session, req, metadata: { reason: "logout" } });
  clearSessionCookie(res);
  setCsrfCookie(res);
  res.json({ data: { ok: true } });
});

router.post("/logout-all", requireDatabase, authenticate, async (req, res) => {
  await revokeAllSessions(req.auth.user._id, "logout_all", req.app.get("io"));
  await recordSecurityEvent({ user: req.auth.user, type: "logout_all", req });
  clearSessionCookie(res);
  setCsrfCookie(res);
  res.json({ data: { ok: true } });
});

router.post("/forgot-password", authRateLimit, requireDatabase, async (req, res) => {
  const address = email(req.body.email);
  if (!smtpUrl) return res.status(503).json({ error: { code: "EMAIL_SERVICE_UNAVAILABLE", message: "Password reset email delivery is not configured." } });
  void address;
  return res.status(501).json({ error: { code: "EMAIL_CHANGE_NOT_IMPLEMENTED", message: "Password reset email delivery is not available yet." } });
});

router.post("/reset-password", authRateLimit, requireDatabase, async (req, res) => {
  const token = requireString(req.body.token, "Reset token", { min: 10, max: 200 });
  const password = passwordValue(req.body.password);
  const user = await User.findOne({ passwordResetTokenHash: hashOpaqueToken(token), passwordResetExpiresAt: { $gt: new Date() }, deletedAt: null }).select("+passwordResetTokenHash");
  if (!user) return res.status(400).json({ error: { code: "RESET_TOKEN_INVALID", message: "That reset link is invalid or expired." } });
  user.passwordHash = await hashPassword(password);
  user.passwordResetTokenHash = null;
  user.passwordResetExpiresAt = null;
  await user.save();
  await revokeAllSessions(user._id, "password_changed", req.app.get("io"));
  await recordSecurityEvent({ user, type: "password_changed", req });
  setCsrfCookie(res);
  res.json({ data: { ok: true } });
});

module.exports = router;
