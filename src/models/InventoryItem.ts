import mongoose, { Schema, Document, Model } from 'mongoose';
import { TimberType, RateUnit, VolumeUnit } from '@/types';

export interface IInventoryItem extends Document {
  itemCode: string;               // e.g. "CT-TEAK-2.5x4x10" or "RL-TEAK-G48x12"
  timberType: TimberType;         // 'CUT_TIMBER' | 'RAW_LOG'
  woodType: string;               // e.g. "Teak (തേക്ക്)", "Anjili (ആഞ്ഞിലി)"
  
  // Cut Timber Dimensions
  cutDimensions?: {
    thickness: number;            // In inches
    width: number;                // In inches
    length: number;               // In feet
  };

  // Raw Log Dimensions
  logDimensions?: {
    dimensionValue: number;       // Measurement
    dimensionType: 'GIRTH' | 'DIAMETER';
    dimensionUnit: 'INCHES' | 'CM';
    length: number;               // Length value
    lengthUnit: 'FEET' | 'METERS';
  };

  unitVolume: number;             // Precalculated volume per single piece (CFT or m³)
  volumeUnit: VolumeUnit;         // 'CFT' or 'CBM'
  
  quantity: number;               // Current on-hand quantity (integer piece count)
  totalVolume: number;            // Cached quantity * unitVolume for fast aggregation
  
  purchaseCost?: number;          // Optional purchase cost per unit/piece
  defaultSellingRate: number;     // Default rate in ₹
  rateUnit: RateUnit;             // 'PER_CFT' | 'PER_PIECE' | 'PER_CBM'
  
  hsnCode?: string;               // TO_BE_CONFIRMED: e.g. "4407" (Cut) or "4403" (Log)
  location?: string;              // Optional yard/storage shed location
  lowStockThreshold?: number;     // Alert threshold (e.g. <= 5 pieces)
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const InventoryItemSchema = new Schema<IInventoryItem>(
  {
    itemCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    timberType: {
      type: String,
      enum: ['CUT_TIMBER', 'RAW_LOG'],
      required: true,
    },
    woodType: {
      type: String,
      required: true,
      trim: true,
    },
    cutDimensions: {
      thickness: { type: Number },
      width: { type: Number },
      length: { type: Number },
    },
    logDimensions: {
      dimensionValue: { type: Number },
      dimensionType: { type: String, enum: ['GIRTH', 'DIAMETER'] },
      dimensionUnit: { type: String, enum: ['INCHES', 'CM'] },
      length: { type: Number },
      lengthUnit: { type: String, enum: ['FEET', 'METERS'] },
    },
    unitVolume: {
      type: Number,
      required: true,
      min: 0,
    },
    volumeUnit: {
      type: String,
      enum: ['CFT', 'CBM'],
      default: 'CFT',
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    totalVolume: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    purchaseCost: {
      type: Number,
      min: 0,
    },
    defaultSellingRate: {
      type: Number,
      required: true,
      min: 0,
    },
    rateUnit: {
      type: String,
      enum: ['PER_CFT', 'PER_PIECE', 'PER_CBM'],
      default: 'PER_CFT',
    },
    hsnCode: {
      type: String,
      trim: true,
    },
    location: {
      type: String,
      trim: true,
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for fast lookup and filtering
InventoryItemSchema.index({ timberType: 1, woodType: 1 });
InventoryItemSchema.index({ isActive: 1, quantity: 1 });

export const InventoryItem: Model<IInventoryItem> =
  mongoose.models.InventoryItem ||
  mongoose.model<IInventoryItem>('InventoryItem', InventoryItemSchema);

export default InventoryItem;
