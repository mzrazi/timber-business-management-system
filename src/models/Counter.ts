import mongoose, { Schema, Document, Model, ClientSession } from 'mongoose';

export interface ICounter extends Document<string> {
  _id: string; // Sequence name, e.g. "invoice_number", "payment_number"
  seq: number;
}

const CounterSchema = new Schema<ICounter>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

export const Counter: Model<ICounter> =
  mongoose.models.Counter || mongoose.model<ICounter>('Counter', CounterSchema);

/**
 * Atomically generates the next sequence value with formatting.
 * Safe against race conditions and concurrent requests.
 */
export async function getNextSequenceValue(
  sequenceName: string,
  options: {
    prefix?: string;
    padLength?: number;
    initialValue?: number;
    session?: ClientSession;
  } = {}
): Promise<{ rawNumber: number; formatted: string }> {
  const { prefix = '', padLength = 4, initialValue = 1, session } = options;

  const counter = await Counter.findByIdAndUpdate(
    sequenceName,
    [{ $set: { seq: { $add: [{ $max: [{ $ifNull: ['$seq', 0] }, initialValue - 1] }, 1] } } }],
    {
      returnDocument: 'after',
      upsert: true,
      updatePipeline: true,
      session,
    }
  );

  // If newly upserted and starting value requested
  if (!counter) throw new Error('Unable to allocate sequence');
  const seq = counter.seq;

  const formatted = `${prefix}${seq.toString().padStart(padLength, '0')}`;
  return { rawNumber: seq, formatted };
}

export default Counter;
