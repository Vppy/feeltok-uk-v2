const Chat = require("../../models/Chat");

async function migrateGroupChatRoles() {
  const result = await Chat.collection.updateMany(
    {
      group: true,
      $or: [
        { owner: { $exists: false } },
        { owner: null },
        { admins: { $exists: false } }
      ]
    },
    [
      {
        $set: {
          owner: { $ifNull: ["$owner", { $arrayElemAt: ["$participants", 0] }] },
          admins: {
            $setUnion: [
              {
                $filter: {
                  input: { $ifNull: ["$admins", []] },
                  as: "admin",
                  cond: { $in: ["$$admin", "$participants"] }
                }
              },
              [{ $ifNull: ["$owner", { $arrayElemAt: ["$participants", 0] }] }]
            ]
          }
        }
      }
    ]
  );
  const migrated = result.modifiedCount || 0;
  if (migrated) {
    console.info(`[Chat migration] Assigned owner/admin roles to ${migrated} legacy group(s).`);
  }
  return migrated;
}

module.exports = { migrateGroupChatRoles };
