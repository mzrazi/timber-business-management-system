import mongoose, { Schema, Model } from 'mongoose';
import { createHash } from 'node:crypto';

interface LoginBucket {
  _id: string;
  attempts: number;
  expiresAt: Date;
}

const schema = new Schema<LoginBucket>({
  _id: { type: String, required: true },
  attempts: { type: Number, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
}, { versionKey: false });

const LoginBucketModel: Model<LoginBucket> = mongoose.models.LoginBucket ||
  mongoose.model<LoginBucket>('LoginBucket', schema);

const WINDOW_MS = 15 * 60 * 1000;

async function takeAttempt(key: string, limit: number, now: number) {
  const windowStart = Math.floor(now / WINDOW_MS) * WINDOW_MS;
  const id = `${key}:${windowStart}`;
  const expiresAt = new Date(windowStart + WINDOW_MS);
  let bucket;
  try {
    bucket = await LoginBucketModel.findByIdAndUpdate(id,
      { $inc: { attempts: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, returnDocument: 'after' });
  } catch (error) {
    // Concurrent upserts can race on the unique _id. Increment the existing bucket.
    if (!(error instanceof mongoose.mongo.MongoServerError) || error.code !== 11000) throw error;
    bucket = await LoginBucketModel.findByIdAndUpdate(id, { $inc: { attempts: 1 } }, { returnDocument: 'after' });
  }
  if (!bucket) throw new Error('Unable to track login attempts');
  return bucket.attempts <= limit;
}

export async function allowLoginAttempt(username: string, now = Date.now()) {
  const accountKey = createHash('sha256').update(username.trim().toLowerCase()).digest('hex');
  if (!await takeAttempt('global', 60, now)) return false;
  return takeAttempt(`account:${accountKey}`, 8, now);
}
