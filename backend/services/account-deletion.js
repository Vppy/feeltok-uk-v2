const crypto = require("crypto");
const mongoose = require("mongoose");
const User = require("../../models/User");
const { DEFAULT_TIMEZONE } = require("../../lib/timezone");
const Session = require("../../models/Session");
const SecurityEvent = require("../../models/SecurityEvent");
const Friendship = require("../../models/Friendship");
const Invite = require("../../models/Invite");
const Notification = require("../../models/Notification");
const DailyMood = require("../../models/DailyMood");
const MindfulnessSession = require("../../models/MindfulnessSession");
const Message = require("../../models/Message");
const Chat = require("../../models/Chat");
const Activity = require("../../models/Activity");
const Story = require("../../models/Story");
const AccountDeletionImageCleanup = require("../../models/AccountDeletionImageCleanup");
const { hashPassword } = require("./auth");

const MESSAGE_TOMBSTONE = "This message was deleted.";
const ACTIVITY_TOMBSTONE = "This feeling is no longer available.";
const ACTIVITY_TOMBSTONE_EMOTION = "Deleted";

function deletionError(code, message, statusCode) {
  const error = new Error(message);
  error.code = code;
  error.statusCode = statusCode;
  return error;
}

function transactionUnsupported(error) {
  if (error.code === 20) return true;
  return /transactions? (?:are|is) not supported|transaction numbers are only allowed|does not support transactions/i.test(String(error.message || ""));
}

async function migrateActivityTombstones() {
  const result = await Activity.updateMany(
    { deletedAt: { $type: "date" } },
    {
      $set: {
        emotion: ACTIVITY_TOMBSTONE_EMOTION,
        message: ACTIVITY_TOMBSTONE
      },
      $unset: { attachment: "" }
    }
  );
  return result.modifiedCount || 0;
}

async function anonymizedEmail(userId, session) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = "deleted+" + userId + "." + crypto.randomBytes(16).toString("hex") + "@deleted.invalid";
    if (!(await User.exists({ email: candidate }).session(session))) return candidate;
  }
  throw deletionError("ACCOUNT_DELETION_EMAIL_UNAVAILABLE", "A unique anonymised email address could not be generated.", 503);
}

async function deleteUserAccount(userId) {
  await AccountDeletionImageCleanup.init();
  const session = await mongoose.startSession();
  let result;

  try {
    await session.withTransaction(async () => {
      result = null;
      const user = await User.findOne({ _id: userId, deletedAt: null }).session(session);

      if (!user) {
        const existing = await User.exists({ _id: userId }).session(session);
        if (!existing) throw deletionError("ACCOUNT_NOT_FOUND", "This account is unavailable.", 404);
        result = { userId, alreadyDeleted: true };
        return;
      }

      const now = new Date();
      const oldEmail = user.email;
      const invites = await Invite.find({ createdBy: userId }).select("_id").session(session).lean();
      const inviteIds = invites.map((invite) => invite._id);

      user.name = "Deleted user";
      user.email = await anonymizedEmail(userId, session);
      user.passwordHash = await hashPassword(crypto.randomBytes(48).toString("hex"));
      user.avatarUrl = null;
      user.avatarImageId = null;
      user.avatarPosition = { objectPosition: "50% 50%", zoom: 1 };
      user.coverUrl = null;
      user.coverImageId = null;
      user.story = "";
      user.favoriteEmotion = null;
      user.status = null;
      user.roles = [];
      user.inviteId = null;
      user.emotionIndex = 0;
      user.notificationPreferences = {
        inApp: false,
        email: false,
        dailyNudge: false,
        feelings: false,
        messages: false,
        friendRequests: false,
        reactions: false,
        muteUntil: null,
        muteLabel: null
      };
      user.privacy = {
        profileVisibility: "private",
        onlineStatus: false,
        lastSeen: false,
        readReceipts: false,
        whoCanSendFeelings: "no-one",
        whoCanSendMessages: "no-one",
        whoCanSendFriendRequests: "no-one"
      };
      user.dnd = {
        enabled: false,
        start: "22:00",
        end: "07:00",
        days: [],
        timezone: DEFAULT_TIMEZONE
      };
      user.blockedUsers = [];
      user.theme = "whistler";
      user.lastLoginAt = null;
      user.lastSeenAt = null;
      user.passwordResetTokenHash = null;
      user.passwordResetExpiresAt = null;
      user.emailVerificationTokenHash = null;
      user.emailVerificationExpiresAt = null;
      user.deactivatedAt = now;
      user.deletedAt = now;
      await user.save({ session });

      await Session.deleteMany({ user: userId }, { session });
      await DailyMood.deleteMany({ user: userId }, { session });
      await MindfulnessSession.deleteMany({ user: userId }, { session });
      await Friendship.deleteMany({ $or: [{ userA: userId }, { userB: userId }] }, { session });
      await User.updateMany({ blockedUsers: userId }, { $pull: { blockedUsers: userId } }, { session });
      await Invite.deleteMany({ createdBy: userId }, { session });
      await Invite.updateMany({ usedBy: userId }, { $set: { usedBy: null } }, { session });
      await Invite.updateMany({ email: oldEmail }, { $set: { email: null } }, { session });
      await Notification.deleteMany({ user: userId }, { session });
      await Notification.updateMany(
        { actor: userId },
        { $set: { actor: null, title: "Deleted account", body: "", metadata: {} } },
        { session }
      );
      const ownedGroups = await Chat.find({ group: true, owner: userId })
        .select("_id participants admins")
        .session(session)
        .lean();
      const ownershipCandidates = [...new Set(ownedGroups.flatMap((chat) =>
        (chat.participants || [])
          .filter((participantId) => String(participantId) !== String(userId))
          .map(String)
      ))];
      const activeCandidates = ownershipCandidates.length
        ? await User.find({ _id: { $in: ownershipCandidates }, deletedAt: null, deactivatedAt: null })
          .select("_id")
          .session(session)
          .lean()
        : [];
      const activeCandidateIds = new Set(activeCandidates.map((candidate) => String(candidate._id)));
      for (const chat of ownedGroups) {
        const remainingAdmins = (chat.admins || []).filter((adminId) =>
          String(adminId) !== String(userId) && activeCandidateIds.has(String(adminId))
        );
        const nextOwner = remainingAdmins[0]
          || (chat.participants || []).find((participantId) =>
            String(participantId) !== String(userId) && activeCandidateIds.has(String(participantId))
          )
          || (chat.participants || []).find((participantId) => String(participantId) !== String(userId));
        if (!nextOwner) throw new Error("Cannot transfer ownership of a group during account deletion.");
        const transferred = await Chat.updateOne(
          { _id: chat._id, group: true, owner: userId },
          { $set: { owner: nextOwner }, $pull: { admins: userId } },
          { session }
        );
        if (!transferred.matchedCount) throw new Error("Cannot transfer ownership of a group during account deletion.");
        await Chat.updateOne(
          { _id: chat._id, group: true, owner: nextOwner },
          { $addToSet: { admins: nextOwner } },
          { session }
        );
      }
      await Chat.updateMany(
        { $or: [{ "settings.user": userId }, { "pinnedMessages.pinnedBy": userId }, { admins: userId }] },
        { $pull: { settings: { user: userId }, pinnedMessages: { pinnedBy: userId }, admins: userId } },
        { session }
      );
      await Message.updateMany(
        { sender: userId },
        {
          $set: { body: MESSAGE_TOMBSTONE, emotion: null, deletedAt: now, reactions: [] },
          $unset: { attachment: "", replyTo: "", forwardedFrom: "", editedAt: "" }
        },
        { session }
      );
      await Message.updateMany(
        { $or: [{ "reactions.user": userId }, { "readBy.user": userId }] },
        { $pull: { reactions: { user: userId }, readBy: { user: userId } } },
        { session }
      );
      await Activity.updateMany(
        { sender: userId },
        {
          $set: {
            message: ACTIVITY_TOMBSTONE,
            emotion: ACTIVITY_TOMBSTONE_EMOTION,
            deletedAt: now
          },
          $unset: { attachment: "" }
        },
        { session }
      );
      await Activity.updateMany({ "savedBy.user": userId }, { $pull: { savedBy: { user: userId } } }, { session });
      await Story.deleteMany({ author: userId }, { session });
      await Story.updateMany({ savedBy: userId }, { $pull: { savedBy: userId } }, { session });
      await SecurityEvent.deleteMany({ user: userId }, { session });

      if (inviteIds.length) {
        await User.updateMany({ inviteId: { $in: inviteIds } }, { $set: { inviteId: null } }, { session });
      }

      await SecurityEvent.create([{
        user: userId,
        type: "account_deleted",
        session: null,
        ipAddress: "",
        userAgent: "",
        metadata: {}
      }], { session });

      await AccountDeletionImageCleanup.create([{
        userId,
        imageIds: [],
        attempts: 0,
        nextAttemptAt: now
      }], { session });

      result = { userId, alreadyDeleted: false };
    }, { readPreference: "primary", readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } });
  } catch (error) {
    if (transactionUnsupported(error)) {
      throw deletionError(
        "ACCOUNT_DELETION_TRANSACTION_UNSUPPORTED",
        "Account deletion requires MongoDB transaction support. No account data was changed.",
        503
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }

  return result;
}

module.exports = { deleteUserAccount, migrateActivityTombstones };
