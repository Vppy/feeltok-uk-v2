const Message = require("../../models/Message");

function unreadMessageQuery({ chatId, userId, messageIds }) {
  return {
    _id: { $in: messageIds },
    chat: chatId,
    sender: { $ne: userId },
    "readBy.user": { $ne: userId }
  };
}

async function markMessagesRead({ chatId, userId, messageIds, MessageModel = Message, now = new Date() }) {
  if (!messageIds.length) return [];
  const query = unreadMessageQuery({ chatId, userId, messageIds });
  const unread = await MessageModel.find(query).select("_id").lean();
  const updatedIds = unread.map((row) => row._id);
  if (!updatedIds.length) return [];
  await MessageModel.updateMany(
    { ...query, _id: { $in: updatedIds } },
    { $push: { readBy: { user: userId, readAt: now } } }
  );
  return updatedIds;
}

module.exports = { markMessagesRead, unreadMessageQuery };
