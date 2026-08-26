import mongoose, { Schema, Document, Model } from 'mongoose';
import { TransactionType } from '@/types';

export interface IInventoryTransaction extends Document {
  itemId: mongoose.Types.ObjectId;
  transactionType: TransactionType; // 'STOCK_IN' | 'SALE' | 'ADJUSTMENT_ADD' | 'ADJUSTMENT_SUB' | 'DAMAGED_LOST' | 'SALE_RETURN'
  quantityChange: number;          // Signed quantity (+10, -5)
  volumeChange: number;            // Signed volume (+12.5 CFT, -6.25 CFT)
  
  quantityBefore: number;          // Snapshot before transaction
  quantityAfter: number;           // Snapshot after transaction
  
  volumeBefore: number;            // Total volume before
  volumeAfter: number;             // Total volume after

  referenceType: 'INITIAL_STOCK' | 'STOCK_IN' | 'SALE' | 'ADJUSTMENT' | 'DAMAGE' | 'RETURN';
  referenceId?: mongoose.Types.ObjectId; // Sale ID or Purchase ID if applicable
  
  unitRate?: number;               // Rate at time of transaction
  reason?: string;                 // Required reason for adjustments or damages
  createdBy?: mongoose.Types.ObjectId; // User who performed the action
  createdAt: Date;
}

const InventoryTransactionSchema = new Schema<IInventoryTransaction>(
  {
    itemId: {
      type: Schema.Types.ObjectId,
      ref: 'InventoryItem',
      required: true,
      index: true,
    },
    transactionType: {
      type: String,
      enum: [
        'STOCK_IN',
        'SALE',
        'ADJUSTMENT_ADD',
        'ADJUSTMENT_SUB',
        'DAMAGED_LOST',
        'SALE_RETURN',
      ],
      required: true,
    },
    quantityChange: {
      type: Number,
      required: true,
    },
    volumeChange: {
      type: Number,
      required: true,
    },
    quantityBefore: {
      type: Number,
      required: true,
      min: 0,
    },
    quantityAfter: {
      type: Number,
      required: true,
      min: 0,
    },
    volumeBefore: {
      type: Number,
      required: true,
      min: 0,
    },
    volumeAfter: {
      type: Number,
      required: true,
      min: 0,
    },
    referenceType: {
      type: String,
      enum: ['INITIAL_STOCK', 'STOCK_IN', 'SALE', 'ADJUSTMENT', 'DAMAGE', 'RETURN'],
      default: 'STOCK_IN',
    },
    referenceId: {
      type: Schema.Types.ObjectId,
    },
    unitRate: {
      type: Number,
    },
    reason: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Immutable: no updatedAt
  }
);

InventoryTransactionSchema.index({ itemId: 1, createdAt: -1 });
InventoryTransactionSchema.index({ transactionType: 1, createdAt: -1 });

export const InventoryTransaction: Model<IInventoryTransaction> =
  mongoose.models.InventoryTransaction ||
  mongoose.model<IInventoryTransaction>(
    'InventoryTransaction',
    InventoryTransactionSchema
  );

export default InventoryTransaction;
