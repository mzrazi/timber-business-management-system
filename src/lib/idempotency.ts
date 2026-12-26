import { createHash } from 'node:crypto';
import mongoose, { Schema, type ClientSession } from 'mongoose';
import { BusinessError } from '@/lib/apiErrors';

interface Receipt {
  _id: string;
  fingerprint: string;
  resultId?: string;
}

const schema = new Schema<Receipt>({
  _id: { type: String, required: true },
  fingerprint: { type: String, required: true },
  resultId: String,
}, { timestamps: true, versionKey: false });

const ReceiptModel = mongoose.models.RequestReceipt || mongoose.model<Receipt>('RequestReceipt', schema);

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value).filter(([, v]) => v !== undefined).sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

function hash(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

export async function idempotentTransaction<T extends { _id: unknown }>(options: {
  operation: 'sale' | 'payment';
  userId?: string;
  key?: string | null;
  payload: unknown;
  work: (session: ClientSession) => Promise<T>;
  load: (id: string, session?: ClientSession) => Promise<T | null>;
}): Promise<T> {
  const { operation, userId, key, payload, work, load } = options;
  if (!userId || !key || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)) {
    throw new BusinessError('A valid Idempotency-Key is required');
  }
  const id = hash(`${userId}:${operation}:${key.toLowerCase()}`);
  const fingerprint = hash(stableJson(payload));
  const replay = async (receipt: Receipt, session?: ClientSession) => {
    if (receipt.fingerprint !== fingerprint) throw new BusinessError('This request key was already used with different details', 409);
    if (!receipt.resultId) throw new BusinessError('Request is still being processed; retry with the same key', 409);
    const result = await load(receipt.resultId, session);
    if (!result) throw new Error('Stored request result is missing');
    return result;
  };

  await ReceiptModel.init();
  const session = await mongoose.startSession();
  try {
    const result = await session.withTransaction(async () => {
      const existing = await ReceiptModel.findById(id).session(session).lean();
      if (existing) return replay(existing, session);
      await ReceiptModel.create([{ _id: id, fingerprint }], { session });
      const created = await work(session);
      await ReceiptModel.updateOne({ _id: id }, { $set: { resultId: String(created._id) } }, { session });
      return created;
    });
    if (!result) throw new Error('Transaction did not return a result');
    return result;
  } catch (error) {
    if (error instanceof mongoose.mongo.MongoServerError && error.code === 11000) {
      const existing = await ReceiptModel.findById(id).lean();
      if (existing) return replay(existing);
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
