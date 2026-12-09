const MindfulnessSession = require("../../models/MindfulnessSession");

async function ensureMindfulnessSessionIndexes() {
  const duplicates = await MindfulnessSession.aggregate([
    { $match: { status: "in-progress" } },
    { $group: { _id: "$user", count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 1 }
  ]);
  if (duplicates.length) {
    throw new Error("Mindfulness session index migration found multiple active sessions for a user. Resolve them manually before starting the server.");
  }

  await MindfulnessSession.collection.createIndex(
    { user: 1, status: 1 },
    {
      unique: true,
      partialFilterExpression: { status: "in-progress" },
      name: "mindfulness_one_active_session_per_user"
    }
  );
}

module.exports = { ensureMindfulnessSessionIndexes };
