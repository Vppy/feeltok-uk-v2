const Activity = require("../../models/Activity");
const Message = require("../../models/Message");
const Notification = require("../../models/Notification");
const Friendship = require("../../models/Friendship");
const Session = require("../../models/Session");
const SecurityEvent = require("../../models/SecurityEvent");
const Chat = require("../../models/Chat");
const MindfulnessSession = require("../../models/MindfulnessSession");

async function buildUserExport(user) {
  const [activities, notifications, friendships, sessions, securityEvents, chats, mindfulnessSessions] = await Promise.all([
    Activity.find({ $or: [{ sender: user._id }, { recipient: user._id }] }).select("-__v").lean(),
    Notification.find({ user: user._id }).select("-__v").lean(),
    Friendship.find({ $or: [{ userA: user._id }, { userB: user._id }] }).select("-__v").lean(),
    Session.find({ user: user._id }).select("-__v").lean(),
    SecurityEvent.find({ user: user._id }).select("-__v").lean(),
    Chat.find({ participants: user._id }).select("_id").lean(),
    MindfulnessSession.find({ user: user._id }).select("-__v").sort({ completedAt: -1 }).lean()
  ]);
  const messages = await Message.find({ chat: { $in: chats.map((chat) => chat._id) } }).select("chat sender body emotion createdAt deliveredAt readBy -_id").lean();
  return {
    exportedAt: new Date().toISOString(),
    account: { id: user._id, email: user.email, createdAt: user.createdAt, roles: user.roles },
    profile: { name: user.name, story: user.story, avatarUrl: user.avatarUrl, coverUrl: user.coverUrl, favoriteEmotion: user.favoriteEmotion, status: user.status },
    preferences: { notificationPreferences: user.notificationPreferences, privacy: user.privacy, dnd: user.dnd },
    sessions,
    securityEvents,
    feelings: activities,
    messages,
    friendships,
    notifications,
    mindfulnessSessions
  };
}

module.exports = { buildUserExport };
