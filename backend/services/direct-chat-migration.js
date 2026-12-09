const Chat = require("../../models/Chat");

async function duplicatePairKeyCount() {
  const cursor = Chat.aggregate([
    { $match: { pairKey: { $exists: true } } },
    { $group: { _id: "$pairKey", count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } }
  ]).cursor({ batchSize: 100 });
  let count = 0;
  for await (const row of cursor) count += row.count;
  return count;
}

async function inspectExistingDirectPairs() {
  const cursor = directPairGroups();
  let duplicatePairs = 0;
  let duplicateChats = 0;
  for await (const group of cursor) {
    if (group.count > 1) {
      duplicatePairs += 1;
      duplicateChats += group.count;
    }
  }
  return { duplicatePairs, duplicateChats };
}

function directPairGroups() {
  return Chat.aggregate([
    {
      $match: {
        group: { $ne: true },
        $expr: {
          $eq: [
            { $size: { $cond: [{ $isArray: "$participants" }, "$participants", []] } },
            2
          ]
        }
      }
    },
    {
      $project: {
        _id: 1,
        participants: {
          $map: {
            input: "$participants",
            as: "participant",
            in: { $toString: "$$participant" }
          }
        }
      }
    },
    {
      $addFields: {
        firstParticipant: { $arrayElemAt: ["$participants", 0] },
        secondParticipant: { $arrayElemAt: ["$participants", 1] }
      }
    },
    {
      $addFields: {
        canonicalPairKey: {
          $cond: [
            { $lt: ["$firstParticipant", "$secondParticipant"] },
            { $concat: ["$firstParticipant", ":", "$secondParticipant"] },
            { $concat: ["$secondParticipant", ":", "$firstParticipant"] }
          ]
        }
      }
    },
    {
      $group: {
        _id: "$canonicalPairKey",
        count: { $sum: 1 },
        chatId: { $first: "$_id" }
      }
    }
  ]).cursor({ batchSize: 500 });
}

async function migrateDirectChatPairKeys() {
  const duplicatePairKeys = await duplicatePairKeyCount();
  if (duplicatePairKeys) {
    throw new Error(
      `Direct-chat pairKey migration found ${duplicatePairKeys} duplicate key records. Resolve these records manually before starting the server.`
    );
  }

  const { duplicatePairs, duplicateChats } = await inspectExistingDirectPairs();
  for (const [keys, options] of Chat.schema.indexes()) {
    await Chat.collection.createIndex(keys, options);
  }

  const writes = [];
  let migrated = 0;

  async function flushWrites() {
    if (!writes.length) return;
    const result = await Chat.collection.bulkWrite(writes.splice(0), { ordered: false });
    migrated += result.modifiedCount || 0;
  }

  try {
    for await (const group of directPairGroups()) {
      if (group.count > 1) continue;

      writes.push({
        updateOne: {
          filter: { _id: group.chatId, pairKey: { $ne: group._id } },
          update: { $set: { pairKey: group._id } }
        }
      });
      if (writes.length >= 500) await flushWrites();
    }
    await flushWrites();
  } catch (error) {
    if (error.code === 11000 || error.writeErrors?.some((writeError) => writeError.code === 11000)) {
      throw new Error("Direct-chat pairKey migration hit a conflicting key. Resolve duplicate direct chats manually.");
    }
    throw error;
  }

  if (duplicatePairs) {
    console.warn(
      `[Chat migration] Found ${duplicatePairs} participant pair(s) with ${duplicateChats} existing direct chats. They were preserved without automatic cleanup; review and resolve duplicates manually.`
    );
  }
  if (migrated) {
    console.info(`[Chat migration] Added pairKey to ${migrated} unambiguous direct chat(s).`);
  }
  return { migrated, duplicatePairs, duplicateChats };
}

module.exports = { migrateDirectChatPairKeys };
