const mongoose = require("mongoose");
const sharp = require("sharp");
const User = require("../../models/User");
const Activity = require("../../models/Activity");
const Message = require("../../models/Message");
const Story = require("../../models/Story");



const BUCKET_NAME = "profileImages";
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_USER_STORAGE_BYTES = 25 * 1024 * 1024;
const MAX_DIMENSION = 8192;
const MAX_PIXELS = 25_000_000;
const SUPPORTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const IMAGE_FIELDS = {
  avatar: { url: "avatarUrl", id: "avatarImageId" },
  cover: { url: "coverUrl", id: "coverImageId" }
};
const imageLocks = new Map();

function imageError(code, message, statusCode = 422) {
  const error = new Error(message);
  error.code = code;
  error.statusCode = statusCode;
  return error;
}

function getBucket() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    throw imageError("DATABASE_UNAVAILABLE", "The shared MongoDB database is not connected.", 503);
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: BUCKET_NAME });
}

function fieldFor(purpose) {
  const fields = IMAGE_FIELDS[purpose];
  if (!fields) throw imageError("IMAGE_PURPOSE_INVALID", "Image purpose is invalid.");
  return fields;
}

function imageIdFromUrl(value) {
  if (!value) return null;
  let pathname;
  try {
    const parsed = new URL(value, "http://localhost");
    pathname = parsed.pathname;
    if (parsed.search || parsed.hash) return null;
  } catch {
    return null;
  }
  const match = pathname.match(/^\/uploads\/([a-f\d]{24})$/i);
  return match && mongoose.isValidObjectId(match[1]) ? new mongoose.Types.ObjectId(match[1]) : null;
}

function imageUrl(id) {
  return "/uploads/" + String(id);
}

function hasImageSignature(buffer, contentType) {
  if (!Buffer.isBuffer(buffer)) return false;
  if (contentType === "image/jpeg") return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (contentType === "image/png") return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (contentType === "image/webp") return buffer.length >= 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";
  return false;
}

async function processImageBuffer(buffer, contentType) {
  if (!SUPPORTED_TYPES.has(contentType) || !Buffer.isBuffer(buffer) || buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES || !hasImageSignature(buffer, contentType)) {
    throw imageError("IMAGE_INVALID", "The uploaded file is not a valid supported image.");
  }
  try {
    const source = sharp(buffer, { limitInputPixels: MAX_PIXELS, failOn: "error" });
    const metadata = await source.metadata();
    const expectedFormat = { "image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp" }[contentType];
    if (metadata.format !== expectedFormat || !metadata.width || !metadata.height || metadata.width > MAX_DIMENSION || metadata.height > MAX_DIMENSION || metadata.width * metadata.height > MAX_PIXELS || (metadata.pages && metadata.pages > 1)) {
      throw imageError("IMAGE_INVALID", "The uploaded image dimensions or format are not supported.");
    }
    let output = sharp(buffer, { limitInputPixels: MAX_PIXELS, failOn: "error" }).rotate();
    if (expectedFormat === "jpeg") output = output.jpeg({ quality: 90, mozjpeg: true });
    if (expectedFormat === "png") output = output.png({ compressionLevel: 9 });
    if (expectedFormat === "webp") output = output.webp({ quality: 90 });
    const result = await output.toBuffer({ resolveWithObject: true });
    if (!result.data.length || result.data.length > MAX_UPLOAD_BYTES) throw imageError("IMAGE_INVALID", "The processed image is too large.");
    return { buffer: result.data, contentType, format: expectedFormat, width: result.info.width, height: result.info.height };
  } catch (error) {
    if (error.code === "IMAGE_INVALID") throw error;
    throw imageError("IMAGE_INVALID", "The uploaded file is not a valid supported image.");
  }
}

async function findImage(id) {
  if (!id || !mongoose.isValidObjectId(id)) return null;
  return getBucket().find({ _id: new mongoose.Types.ObjectId(id) }).next();
}
async function assertUserStorageQuota(userId, incomingBytes) {
  const files = await getBucket()
    .find({ "metadata.ownerId": String(userId) })
    .toArray();

  const usedBytes = files.reduce(
    (total, file) => total + (file.length || 0),
    0
  );

  if (usedBytes + incomingBytes > MAX_USER_STORAGE_BYTES) {
    throw imageError(
      "STORAGE_QUOTA_EXCEEDED",
      "Your image storage limit has been reached. Delete an existing image before uploading another.",
      413
    );
  }
}

async function assertOwnedAttachment({ url, userId, purpose }) {
  const match = typeof url === "string" && url.match(/^\/uploads\/attachments\/([a-f\d]{24})$/i);
  if (!match) throw imageError("IMAGE_INVALID", "Choose a valid uploaded image.");
  const file = await findImage(match[1]);
  if (!file) throw imageError("IMAGE_NOT_FOUND", "The uploaded image is no longer available.");
  if (String(file.metadata?.ownerId) !== String(userId) || file.metadata?.purpose !== purpose) throw imageError("IMAGE_FORBIDDEN", "That image is not available for this action.", 403);
  return { kind: "image", url: "/uploads/attachments/" + String(file._id) };
}

async function assertOwnedImage({ id, userId, purpose }) {
  fieldFor(purpose);
  const file = await findImage(id);
  if (!file) throw imageError("IMAGE_NOT_FOUND", "The image is no longer available.", 422);
  if (String(file.metadata?.ownerId) !== String(userId) || file.metadata?.purpose !== purpose) throw imageError("IMAGE_FORBIDDEN", "That image is not available for this account.", 403);
  return file;
}

async function deleteOwnedImage({ id, userId, purpose }) {
  if (!id) return false;
  const file = await assertOwnedImage({ id, userId, purpose }).catch((error) => {
    if (error.code === "IMAGE_NOT_FOUND") return null;
    throw error;
  });
  if (!file) return false;
  await getBucket().delete(file._id);
  return true;
}

async function cleanupReplacedImage({ oldId, newId, userId, purpose }) {
  if (!oldId || (newId && String(oldId) === String(newId))) return false;
  const fields = fieldFor(purpose);
  const current = await User.findById(userId).select(fields.url + " " + fields.id).lean();
  const currentId = current?.[fields.id] || imageIdFromUrl(current?.[fields.url]);
  if (currentId && String(currentId) === String(oldId)) return false;
  try {
    return await deleteOwnedImage({ id: oldId, userId, purpose });
  } catch {
    return false;
  }
}

async function storeUserImage({ userId, purpose, file }) {
  const fields = fieldFor(purpose);
  const processed = await processImageBuffer(file.buffer, file.mimetype);

  await assertUserStorageQuota(userId, processed.buffer.length);

  const bucket = getBucket();
  const id = new mongoose.Types.ObjectId();
  const filename = String(userId) + "-" + purpose + "-" + id + "." + processed.format;
  const uploadStream = bucket.openUploadStreamWithId(id, filename, {
    contentType: processed.contentType,
    metadata: {
      ownerId: String(userId),
      purpose,
      originalName: String(file.originalname || "image").slice(0, 120),
      width: processed.width,
      height: processed.height,
      uploadedAt: new Date()
    }
  });
  await new Promise((resolve, reject) => {
    uploadStream.once("finish", resolve);
    uploadStream.once("error", reject);
    uploadStream.end(processed.buffer);
  });

  let previous;
  try {
    previous = await User.findOneAndUpdate(
      { _id: userId, deletedAt: null, deactivatedAt: null },
      { $set: { [fields.url]: imageUrl(id), [fields.id]: id } },
      { new: false, runValidators: true }
    );
    if (!previous) throw imageError("ACCOUNT_UNAVAILABLE", "This account is unavailable.", 404);
  } catch (error) {
    await bucket.delete(id).catch(() => {});
    throw error;
  }

  const previousId = previous[fields.id] || imageIdFromUrl(previous[fields.url]);
  await cleanupReplacedImage({ oldId: previousId, newId: id, userId, purpose });
  return { id, url: imageUrl(id), name: String(id), size: processed.buffer.length, contentType: processed.contentType, width: processed.width, height: processed.height };
}

async function storeAttachmentImage({ userId, purpose, file }) {
  if (!["activity", "message", "story"].includes(purpose)) throw imageError("IMAGE_PURPOSE_INVALID", "Image purpose is invalid.");
  const processed = await processImageBuffer(file.buffer, file.mimetype);

  await assertUserStorageQuota(userId, processed.buffer.length);

  const bucket = getBucket();
  const id = new mongoose.Types.ObjectId();
  const filename = String(userId) + "-" + purpose + "-" + id + "." + processed.format;
  const stream = bucket.openUploadStreamWithId(id, filename, { contentType: processed.contentType, metadata: { ownerId: String(userId), purpose, originalName: String(file.originalname || "image").slice(0, 120), width: processed.width, height: processed.height, uploadedAt: new Date() } });
  await new Promise((resolve, reject) => { stream.once("finish", resolve); stream.once("error", reject); stream.end(processed.buffer); });
  if (!(await User.exists({ _id: userId, deletedAt: null, deactivatedAt: null }))) {
    await bucket.delete(id);
    throw imageError("ACCOUNT_UNAVAILABLE", "This account is unavailable.", 404);
  }
  return { id, url: "/uploads/attachments/" + String(id), name: String(id), size: processed.buffer.length, contentType: processed.contentType, width: processed.width, height: processed.height };
}

async function cleanupDeletedUserImages(userId, { beforeDelete } = {}) {
  const bucket = getBucket();
  const files = await bucket.find({ "metadata.ownerId": String(userId) }).toArray();
  const result = { deleted: 0, retained: 0, failedFileIds: [] };

  for (const file of files) {
    if (beforeDelete) await beforeDelete(file._id);
    const profileUrl = imageUrl(file._id);
    const attachmentUrl = "/uploads/attachments/" + String(file._id);
    const referenced = await Promise.all([
      User.exists({
        $or: [
          { avatarImageId: file._id },
          { coverImageId: file._id },
          { avatarUrl: profileUrl },
          { coverUrl: profileUrl }
        ]
      }),
      Activity.exists({ "attachment.url": { $in: [profileUrl, attachmentUrl] } }),
      Message.exists({ "attachment.url": { $in: [profileUrl, attachmentUrl] } }),
      Story.exists({ coverImageUrl: attachmentUrl })
    ]);

    if (referenced.some(Boolean)) {
      result.retained += 1;
      continue;
    }

    try {
      await bucket.delete(file._id);
      result.deleted += 1;
    } catch {
      const stillExists = await bucket.find({ _id: file._id }).next();
      if (stillExists) result.failedFileIds.push(String(file._id));
      else result.deleted += 1;
    }
  }

  return result;
}

async function withUserImageLock(userId, task) {
  const key = String(userId);
  const previous = imageLocks.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => { release = resolve; });
  const queued = previous.then(() => current);
  imageLocks.set(key, queued);
  await previous;
  try {
    return await task();
  } finally {
    release();
    if (imageLocks.get(key) === queued) imageLocks.delete(key);
  }
}

module.exports = {
  BUCKET_NAME,
  MAX_UPLOAD_BYTES,
  imageIdFromUrl,
  imageUrl,
  findImage,
  assertOwnedAttachment,
  assertOwnedImage,
  assertUserStorageQuota,
  MAX_USER_STORAGE_BYTES,
  processImageBuffer,
  storeUserImage,
  storeAttachmentImage,
  cleanupDeletedUserImages,
  cleanupReplacedImage,
  withUserImageLock,
  getBucket
};
