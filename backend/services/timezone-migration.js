const User = require("../../models/User");
const { DEFAULT_TIMEZONE, isValidIanaTimezone } = require("../../lib/timezone");

async function migrateInvalidDndTimezones() {
  const cursor = User.find({}).select("_id dnd.timezone").lean().cursor();
  let migrated = 0;

  for await (const user of cursor) {
    const timezone = user.dnd?.timezone;
    if (isValidIanaTimezone(timezone)) continue;

    const filter = { _id: user._id };
    if (user.dnd && Object.prototype.hasOwnProperty.call(user.dnd, "timezone")) {
      filter["dnd.timezone"] = timezone;
    } else {
      filter["dnd.timezone"] = { $exists: false };
    }

    const result = await User.updateOne(filter, {
      $set: { "dnd.timezone": DEFAULT_TIMEZONE }
    });
    migrated += result.modifiedCount || 0;
  }

  return migrated;
}

module.exports = { migrateInvalidDndTimezones };
