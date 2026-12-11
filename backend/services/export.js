const { Readable } = require("node:stream");
const Activity = require("../../models/Activity");
const Chat = require("../../models/Chat");
const DailyMood = require("../../models/DailyMood");
const Friendship = require("../../models/Friendship");
const Invite = require("../../models/Invite");
const Message = require("../../models/Message");
const MindfulnessSession = require("../../models/MindfulnessSession");
const Notification = require("../../models/Notification");
const SecurityEvent = require("../../models/SecurityEvent");
const Story = require("../../models/Story");
const Session = require("../../models/Session");
const User = require("../../models/User");

const CURSOR_BATCH_SIZE = 100;
const CHAT_BATCH_SIZE = 50;

function id(value) {
  return String(value?._id || value || "");
}

function queryAtExportTime(query, cutoff) {
  return {
    $and: [
      query,
      { $or: [{ createdAt: { $lte: cutoff } }, { createdAt: { $exists: false } }] }
    ]
  };
}

function cursorFor(model, query, projection, cutoff, sort = { createdAt: 1, _id: 1 }) {
  return model.find(queryAtExportTime(query, cutoff))
    .select(projection)
    .sort(sort)
    .lean()
    .cursor({ batchSize: CURSOR_BATCH_SIZE });
}

function activityForExport(activity, userId) {
  const sentByYou = id(activity.sender) === userId;
  const receivedByYou = id(activity.recipient) === userId;
  const involved = sentByYou || receivedByYou;
  const isDeleted = Boolean(activity.deletedAt);
  const savedEntry = (activity.savedBy || []).find((entry) => id(entry.user) === userId);
  return {
    id: activity._id,
    direction: sentByYou ? "sent" : receivedByYou ? "received" : "saved",
    otherUserId: involved ? (sentByYou ? activity.recipient : activity.sender) : undefined,
    clientId: sentByYou ? activity.clientId : undefined,
    emotion: involved && !isDeleted ? activity.emotion : null,
    message: involved && !isDeleted ? activity.message : null,
    attachment: involved && !isDeleted ? activity.attachment || null : null,
    acknowledgedAt: involved ? activity.acknowledgedAt : null,
    editedAt: involved ? activity.editedAt : null,
    deletedAt: involved ? activity.deletedAt : null,
    savedByYou: Boolean(savedEntry),
    savedAt: savedEntry?.savedAt || null,
    reciprocates: involved ? activity.reciprocates : null,
    createdAt: activity.createdAt,
    updatedAt: activity.updatedAt
  };
}

function messageForExport(message, userId) {
  const sentByYou = id(message.sender) === userId;
  const isDeleted = Boolean(message.deletedAt);
  const ownReadReceipt = (message.readBy || []).find((entry) => id(entry.user) === userId);
  return {
    id: message._id,
    chatId: message.chat,
    sentByYou,
    clientId: sentByYou ? message.clientId : undefined,
    body: isDeleted ? null : message.body,
    emotion: isDeleted ? null : message.emotion,
    attachment: isDeleted ? null : message.attachment || null,
    replyToId: message.replyTo,
    forwardedFromId: message.forwardedFrom,
    reactions: isDeleted ? [] : (message.reactions || []).map((reaction) => ({
      byYou: id(reaction.user) === userId,
      emotion: reaction.emotion,
      emoji: reaction.emoji,
      createdAt: reaction.createdAt
    })),
    deliveredAt: message.deliveredAt,
    readByYouAt: ownReadReceipt?.readAt || null,
    editedAt: message.editedAt,
    deletedAt: message.deletedAt,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt
  };
}

function friendshipForExport(friendship, userId) {
  const userA = id(friendship.userA);
  const otherUserId = userA === userId ? friendship.userB : friendship.userA;
  return {
    id: friendship._id,
    status: friendship.status,
    otherUserId,
    requestedByYou: id(friendship.requestedBy) === userId,
    requestVersion: friendship.requestVersion,
    respondedAt: friendship.respondedAt,
    createdAt: friendship.createdAt,
    updatedAt: friendship.updatedAt
  };
}

function notificationForExport(notification, userId) {
  const metadata = {};
  for (const key of ["requestType", "requestVersion"]) {
    if (notification.metadata?.[key] !== undefined) metadata[key] = notification.metadata[key];
  }
  return {
    id: notification._id,
    kind: notification.kind,
    title: notification.title,
    body: notification.body,
    metadata,
    actorIsYou: id(notification.actor) === userId,
    readAt: notification.readAt,
    deliveredAt: notification.deliveredAt,
    deletedAt: notification.deletedAt,
    createdAt: notification.createdAt,
    updatedAt: notification.updatedAt
  };
}

function chatForExport(chat, userId) {
  const ownSettings = (chat.settings || []).find((setting) => id(setting.user) === userId);
  return {
    id: chat._id,
    title: chat.title,
    group: chat.group,
    lastMessageAt: chat.lastMessageAt,
    settings: ownSettings ? {
      pinned: ownSettings.pinned,
      archived: ownSettings.archived,
      muted: ownSettings.muted,
      mutedUntil: ownSettings.mutedUntil,
      muteLabel: ownSettings.muteLabel
    } : null,
    pinnedMessages: (chat.pinnedMessages || [])
      .filter((pin) => id(pin.pinnedBy) === userId)
      .map((pin) => ({ messageId: pin.message, pinnedAt: pin.pinnedAt })),
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt
  };
}

async function* messagesForChats(chatIds, cutoff) {
  const cursor = cursorFor(
    Message,
    { chat: { $in: chatIds } },
    "_id chat sender clientId body emotion attachment replyTo forwardedFrom reactions deliveredAt readBy editedAt deletedAt createdAt updatedAt",
    cutoff
  );
  let iterationError;
  let closeError;
  try {
    for await (const message of cursor) yield message;
  } catch (error) {
    iterationError = error;
  } finally {
    try {
      await cursor.close();
    } catch (error) {
      closeError = error;
    }
  }
  if (iterationError) throw iterationError;
  if (closeError) throw closeError;
}

async function* messagesForUser(userId, cutoff) {
  const chatCursor = cursorFor(Chat, { participants: userId }, "_id", cutoff, { _id: 1 });
  let batch = [];
  let iterationError;
  let closeError;
  try {
    for await (const chat of chatCursor) {
      batch.push(chat._id);
      if (batch.length === CHAT_BATCH_SIZE) {
        yield* messagesForChats(batch, cutoff);
        batch = [];
      }
    }
    if (batch.length) yield* messagesForChats(batch, cutoff);
  } catch (error) {
    iterationError = error;
  } finally {
    try {
      await chatCursor.close();
    } catch (error) {
      closeError = error;
    }
  }
  if (iterationError) throw iterationError;
  if (closeError) throw closeError;
}

async function* streamArray(name, cursor, project) {
  yield `,"${name}":[`;
  let first = true;
  let iterationError;
  let closeError;
  try {
    for await (const document of cursor) {
      const value = project(document);
      yield `${first ? "" : ","}${JSON.stringify(value)}`;
      first = false;
    }
  } catch (error) {
    iterationError = error;
  } finally {
    try {
      if (typeof cursor.close === "function") await cursor.close();
      else if (typeof cursor.return === "function") await cursor.return();
    } catch (error) {
      closeError = error;
    }
  }
  if (iterationError) throw iterationError;
  if (closeError) throw closeError;
  yield "]";
}

async function* userExportChunks(user) {
  const exportedAt = new Date();
  const cutoff = exportedAt;
  const userId = id(user?._id);
  const account = await User.findById(user._id)
    .select("_id email name createdAt updatedAt roles avatarUrl avatarImageId avatarPosition coverUrl coverImageId story favoriteEmotion status inviteId emotionIndex notificationPreferences privacy dnd blockedUsers theme lastLoginAt lastSeenAt deactivatedAt deletedAt")
    .lean();
  if (!account) {
    const error = new Error("The account is no longer available for export.");
    error.statusCode = 404;
    throw error;
  }

  const staticData = {
    data: {
      exportedAt: exportedAt.toISOString(),
      account: {
        id: account._id,
        email: account.email,
        roles: account.roles,
        invitedByInviteId: account.inviteId,
        createdAt: account.createdAt,
        updatedAt: account.updatedAt,
        lastLoginAt: account.lastLoginAt,
        lastSeenAt: account.lastSeenAt,
        deactivatedAt: account.deactivatedAt,
        deletedAt: account.deletedAt
      },
      profile: {
        name: account.name,
        story: account.story,
        avatarUrl: account.avatarUrl,
        avatarImageId: account.avatarImageId,
        avatarPosition: account.avatarPosition,
        coverUrl: account.coverUrl,
        coverImageId: account.coverImageId,
        favoriteEmotion: account.favoriteEmotion,
        status: account.status,
        emotionIndex: account.emotionIndex
      },
      preferences: {
        notificationPreferences: account.notificationPreferences,
        privacy: account.privacy,
        dnd: account.dnd,
        theme: account.theme
      },
      blockedUserIds: (account.blockedUsers || []).map(id)
    }
  };

  yield JSON.stringify(staticData).slice(0, -2);

  yield* streamArray("sessions", cursorFor(
    Session,
    { user: account._id },
    "_id browser operatingSystem lastActiveAt expiresAt revokedAt createdAt updatedAt",
    cutoff
  ), (session) => ({
    id: session._id,
    browser: session.browser,
    operatingSystem: session.operatingSystem,
    lastActiveAt: session.lastActiveAt,
    expiresAt: session.expiresAt,
    revokedAt: session.revokedAt,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt
  }));

  yield* streamArray("securityEvents", cursorFor(
    SecurityEvent,
    { user: account._id },
    "_id type createdAt",
    cutoff
  ), (event) => ({ id: event._id, type: event.type, createdAt: event.createdAt }));

  yield* streamArray("stories", cursorFor(
    Story,
    { $or: [{ author: account._id }, { savedBy: account._id }] },
    "_id title slug excerpt content category coverImageUrl readTime author status publishedAt createdAt updatedAt savedBy",
    cutoff
  ), (story) => ({
    id: story._id, title: story.title, slug: story.slug, excerpt: story.excerpt,
    content: story.content, category: story.category, coverImageUrl: story.coverImageUrl,
    readTime: story.readTime, authorId: story.author, status: story.status,
    publishedAt: story.publishedAt, saved: (story.savedBy || []).some((entry) => id(entry) === userId),
    createdAt: story.createdAt, updatedAt: story.updatedAt
  }));

  yield* streamArray("feelings", cursorFor(
    Activity,
    { $or: [{ sender: account._id }, { recipient: account._id }, { "savedBy.user": account._id }] },
    "_id sender recipient clientId emotion message attachment acknowledgedAt editedAt deletedAt savedBy reciprocates createdAt updatedAt",
    cutoff
  ), (activity) => activityForExport(activity, userId));

  yield* streamArray("messages", messagesForUser(account._id, cutoff), (message) => messageForExport(message, userId));

  yield* streamArray("friendships", cursorFor(
    Friendship,
    { $or: [{ userA: account._id }, { userB: account._id }] },
    "_id userA userB requestedBy status requestVersion respondedAt createdAt updatedAt",
    cutoff
  ), (friendship) => friendshipForExport(friendship, userId));

  yield* streamArray("notifications", cursorFor(
    Notification,
    { user: account._id },
    "_id actor kind title body metadata readAt deliveredAt deletedAt createdAt updatedAt",
    cutoff
  ), (notification) => notificationForExport(notification, userId));

  yield* streamArray("dailyMoods", cursorFor(
    DailyMood,
    { user: account._id },
    "_id dateKey timezone mood skipped createdAt updatedAt",
    cutoff,
    { dateKey: 1, _id: 1 }
  ), (mood) => ({
    id: mood._id,
    dateKey: mood.dateKey,
    timezone: mood.timezone,
    mood: mood.mood,
    skipped: mood.skipped,
    createdAt: mood.createdAt,
    updatedAt: mood.updatedAt
  }));

  yield* streamArray("mindfulnessSessions", cursorFor(
    MindfulnessSession,
    { user: account._id, $or: [{ status: "completed" }, { status: { $exists: false } }] },
    "_id activity minutes startedAt completedAt createdAt updatedAt",
    cutoff,
    { completedAt: 1, _id: 1 }
  ), (session) => ({
    id: session._id,
    activity: session.activity,
    minutes: session.minutes,
    startedAt: session.startedAt,
    completedAt: session.completedAt,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt
  }));

  const inviteClauses = [{ createdBy: account._id }, { usedBy: account._id }];
  if (account.inviteId) inviteClauses.push({ _id: account.inviteId });
  const inviteQuery = { $or: inviteClauses };
  yield* streamArray("invites", cursorFor(
    Invite,
    inviteQuery,
    "_id createdBy usedBy status expiresAt usedAt createdAt updatedAt",
    cutoff
  ), (invite) => ({
    id: invite._id,
    createdByYou: id(invite.createdBy) === userId,
    used: Boolean(invite.usedBy),
    status: invite.status,
    expiresAt: invite.expiresAt,
    usedAt: invite.usedAt,
    createdAt: invite.createdAt,
    updatedAt: invite.updatedAt
  }));

  yield* streamArray("chats", cursorFor(
    Chat,
    { participants: account._id },
    "_id title group lastMessageAt settings pinnedMessages createdAt updatedAt",
    cutoff
  ), (chat) => chatForExport(chat, userId));

  yield "}}";
}

function createUserExportStream(user) {
  return Readable.from(userExportChunks(user));
}

module.exports = { createUserExportStream };
