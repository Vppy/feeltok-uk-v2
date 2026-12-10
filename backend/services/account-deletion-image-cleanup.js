const mongoose = require("mongoose");
const AccountDeletionImageCleanup = require("../../models/AccountDeletionImageCleanup");
const {
  cleanupDeletedUserImages,
  getBucket,
  withUserImageLock
} = require("./image-storage");

const MAX_ATTEMPTS = 8;
const POLL_INTERVAL_MS = 10000;
const BASE_RETRY_DELAY_MS = 30000;
const MAX_RETRY_DELAY_MS = 60 * 60 * 1000;
const JOB_LOCK_MS = 10 * 60 * 1000;
const MAX_JOBS_PER_TICK = 5;

function retryDelay(attempt) {
  return Math.min(BASE_RETRY_DELAY_MS * (2 ** Math.max(0, attempt - 1)), MAX_RETRY_DELAY_MS);
}

async function claimJob(now) {
  return AccountDeletionImageCleanup.findOneAndUpdate(
    {
      status: { $in: ["pending", "processing"] },
      attempts: { $lt: MAX_ATTEMPTS },
      nextAttemptAt: { $lte: now },
      $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }]
    },
    {
      $set: { status: "processing", lockedUntil: new Date(now.getTime() + JOB_LOCK_MS) },
      $inc: { attempts: 1 }
    },
    { new: true, sort: { nextAttemptAt: 1, createdAt: 1 } }
  ).lean();
}

async function markExhaustedJobs(now) {
  await AccountDeletionImageCleanup.updateMany(
    {
      status: { $in: ["pending", "processing"] },
      attempts: { $gte: MAX_ATTEMPTS },
      $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }]
    },
    {
      $set: {
        status: "failed",
        lockedUntil: null,
        lastFailureAt: now,
        lastErrorCode: "ATTEMPTS_EXHAUSTED"
      }
    }
  );
}

function safeFailureCode(error) {
  const code = error?.code;
  return typeof code === "string" && /^[A-Z0-9_]{1,80}$/.test(code)
    ? code
    : "IMAGE_CLEANUP_FAILED";
}

async function renewJobLease(job) {
  const now = new Date();
  const lockedUntil = new Date(now.getTime() + JOB_LOCK_MS);
  const renewed = await AccountDeletionImageCleanup.updateOne(
    {
      _id: job._id,
      status: "processing",
      $and: [
        { lockedUntil: job.lockedUntil },
        { lockedUntil: { $gt: now } }
      ]
    },
    { $set: { lockedUntil } }
  );
  if (!renewed.matchedCount) {
    const error = new Error("The image cleanup job lease is no longer owned by this worker.");
    error.code = "IMAGE_CLEANUP_LEASE_LOST";
    throw error;
  }
  job.lockedUntil = lockedUntil;
}

async function rescheduleJob(job, imageIds, errorCode) {
  const exhausted = job.attempts >= MAX_ATTEMPTS;
  const now = new Date();
  const update = {
    imageIds,
    status: exhausted ? "failed" : "pending",
    lockedUntil: null,
    lastFailureAt: now,
    lastErrorCode: errorCode
  };
  if (!exhausted) update.nextAttemptAt = new Date(now.getTime() + retryDelay(job.attempts));

  const result = await AccountDeletionImageCleanup.updateOne(
    { _id: job._id, status: "processing", lockedUntil: job.lockedUntil },
    { $set: update }
  );
  if (!result.matchedCount) {
    console.warn(JSON.stringify({
      level: "warn",
      code: "ACCOUNT_DELETION_IMAGE_CLEANUP_LEASE_LOST",
      attempt: job.attempts
    }));
    return;
  }
  console.error(JSON.stringify({
    level: "error",
    code: exhausted ? "ACCOUNT_DELETION_IMAGE_CLEANUP_EXHAUSTED" : "ACCOUNT_DELETION_IMAGE_CLEANUP_RETRY_SCHEDULED",
    failureCode: errorCode,
    exhausted,
    attempt: job.attempts,
    maxAttempts: MAX_ATTEMPTS
  }));
}

async function processJob(job) {
  let retryImageIds = (job.imageIds || []).map((id) => String(id));

  try {
    const cleanup = await withUserImageLock(job.userId, async () => {
      await renewJobLease(job);
      const currentFiles = await getBucket()
        .find({ "metadata.ownerId": String(job.userId) })
        .project({ _id: 1 })
        .toArray();
      retryImageIds = [...new Set(retryImageIds.concat(currentFiles.map((file) => String(file._id))))];

      const persisted = await AccountDeletionImageCleanup.updateOne(
        { _id: job._id, status: "processing", lockedUntil: job.lockedUntil },
        { $set: { imageIds: retryImageIds.map((id) => new mongoose.Types.ObjectId(id)) } }
      );
      if (!persisted.matchedCount) {
        const error = new Error("The image cleanup job lease is no longer owned by this worker.");
        error.code = "IMAGE_CLEANUP_LEASE_LOST";
        throw error;
      }

      return cleanupDeletedUserImages(job.userId, {
        beforeDelete: () => renewJobLease(job)
      });
    });

    if (cleanup.failedFileIds.length) {
      retryImageIds = cleanup.failedFileIds;
      await rescheduleJob(
        job,
        retryImageIds.map((id) => new mongoose.Types.ObjectId(id)),
        "IMAGE_DELETE_FAILED"
      );
      return;
    }

    await AccountDeletionImageCleanup.deleteOne({
      _id: job._id,
      status: "processing",
      lockedUntil: job.lockedUntil
    });
  } catch (error) {
    await rescheduleJob(
      job,
      retryImageIds.map((id) => new mongoose.Types.ObjectId(id)),
      safeFailureCode(error)
    );
  }
}

async function processDueJobs() {
  await AccountDeletionImageCleanup.init();
  const now = new Date();
  await markExhaustedJobs(now);

  for (let count = 0; count < MAX_JOBS_PER_TICK; count += 1) {
    const job = await claimJob(new Date());
    if (!job) return;
    await processJob(job);
  }
}

function startAccountDeletionImageCleanupWorker() {
  let stopped = false;
  let running = false;
  let timer = null;
  let inFlight = Promise.resolve();

  async function tick() {
    if (stopped) return;
    if (!running && mongoose.connection.readyState === 1) {
      running = true;
      inFlight = (async () => {
        try {
          await processDueJobs();
        } catch (error) {
          console.error(JSON.stringify({
            level: "error",
            code: "ACCOUNT_DELETION_IMAGE_CLEANUP_WORKER_FAILED",
            failureCode: safeFailureCode(error)
          }));
        } finally {
          running = false;
        }
      })();
      await inFlight;
    }
    if (!stopped) {
      timer = setTimeout(tick, POLL_INTERVAL_MS);
      timer.unref();
    }
  }

  void tick();
  return async () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    await inFlight;
  };
}

module.exports = { startAccountDeletionImageCleanupWorker };
