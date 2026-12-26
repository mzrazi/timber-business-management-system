import mongoose, { Schema, Document, Model } from 'mongoose';
import { TimberType, RateUnit, TaxType, PaymentStatus } from '@/types';

export interface ISaleItem {
  itemId: mongoose.Types.ObjectId;
  timberType: TimberType;
  woodType: string;
  itemDescription: string;       // e.g. "Teak Sawn 2.5″ × 4″ × 10′"
  dimensionsSnapshot?: Record<string, unknown>;
  unitVolume: number;            // Volume in CFT or m³ per piece
  volumeUnit?: 'CFT' | 'CBM';
  quantity: number;              // Count of pieces sold
  totalVolume: number;           // quantity * unitVolume
  rateUnit: RateUnit;
  unitRate: number;              // Rate per CFT / Piece / m³
  taxableAmount: number;         // Rate * Volume or Rate * Qty
  gstRatePercent: number;        // e.g. 18
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalAmount: number;           // taxableAmount + taxes
}

export interface ISale extends Document {
  invoiceNumber: string;         // e.g. "INV-0001" (unique)
  customerId: mongoose.Types.ObjectId;
  
  // Historical snapshot of customer details to preserve historical integrity
  customerSnapshot: {
    name: string;
    phone: string;
    address?: {
      street?: string;
      city?: string;
      state?: string;
      stateCode?: string;
      pincode?: string;
    };
    gstin?: string;
  };

  // Historical snapshot of business profile & optional banking at time of invoice creation
  businessSnapshot?: {
    businessName?: string;
    tagline?: string;
    address?: {
      line1?: string;
      city?: string;
      state?: string;
      stateCode?: string;
      pincode?: string;
    };
    phone?: string;
    gstin?: string;
    pan?: string;
    bankDetails?: {
      bankName?: string;
      accountName?: string;
      accountNumber?: string;
      ifscCode?: string;
      branchName?: string;
      upiId?: string;
    };
    termsAndConditions?: string[];
  };

  saleDate: Date;
  items: ISaleItem[];
  
  subtotalTaxableAmount: number;
  taxType: TaxType;              // 'INTRA_STATE' | 'INTER_STATE'
  totalCgstAmount: number;
  totalSgstAmount: number;
  totalIgstAmount: number;
  totalTaxAmount: number;
  roundOffAmount: number;
  grandTotalAmount: number;
  
  paidAmount: number;            // Total amount paid to date
  balanceDueAmount: number;      // grandTotalAmount - paidAmount
  paymentStatus: PaymentStatus;  // 'PAID' | 'PARTIALLY_PAID' | 'UNPAID'
  
  notes?: string;
  status: 'CONFIRMED' | 'CANCELLED';
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const SaleItemSchema = new Schema<ISaleItem>(
  {
    itemId: {
      type: Schema.Types.ObjectId,
      ref: 'InventoryItem',
      required: true,
    },
    timberType: {
      type: String,
      enum: ['CUT_TIMBER', 'RAW_LOG'],
      required: true,
    },
    woodType: { type: String, required: true },
    itemDescription: { type: String, required: true },
    dimensionsSnapshot: { type: Schema.Types.Mixed },
    unitVolume: { type: Number, required: true },
    volumeUnit: { type: String, enum: ['CFT', 'CBM'] },
    quantity: { type: Number, required: true, min: 1 },
    totalVolume: { type: Number, required: true },
    rateUnit: { type: String, enum: ['PER_CFT', 'PER_PIECE', 'PER_CBM'], required: true },
    unitRate: { type: Number, required: true, min: 0 },
    taxableAmount: { type: Number, required: true, min: 0 },
    gstRatePercent: { type: Number, required: true, min: 0 },
    cgstAmount: { type: Number, default: 0 },
    sgstAmount: { type: Number, default: 0 },
    igstAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const SaleSchema = new Schema<ISale>(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true,
    },
    customerSnapshot: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      address: {
        street: { type: String },
        city: { type: String },
        state: { type: String },
        stateCode: { type: String },
        pincode: { type: String },
      },
      gstin: { type: String },
    },
    businessSnapshot: {
      businessName: { type: String },
      tagline: { type: String },
      address: {
        line1: { type: String },
        city: { type: String },
        state: { type: String },
        stateCode: { type: String },
        pincode: { type: String },
      },
      phone: { type: String },
      gstin: { type: String },
      pan: { type: String },
      bankDetails: {
        bankName: { type: String },
        accountName: { type: String },
        accountNumber: { type: String },
        ifscCode: { type: String },
        branchName: { type: String },
        upiId: { type: String },
      },
      termsAndConditions: { type: [String] },
    },
    saleDate: {
      type: Date,
      default: Date.now,
      required: true,
      index: true,
    },
    items: {
      type: [SaleItemSchema],
      required: true,
      validate: [(val: ISaleItem[]) => val.length > 0, 'At least one sale item is required'],
    },
    subtotalTaxableAmount: { type: Number, required: true, min: 0 },
    taxType: {
      type: String,
      enum: ['INTRA_STATE', 'INTER_STATE'],
      default: 'INTRA_STATE',
      required: true,
    },
    totalCgstAmount: { type: Number, default: 0 },
    totalSgstAmount: { type: Number, default: 0 },
    totalIgstAmount: { type: Number, default: 0 },
    totalTaxAmount: { type: Number, required: true, min: 0 },
    roundOffAmount: { type: Number, default: 0 },
    grandTotalAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    balanceDueAmount: { type: Number, required: true, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['PAID', 'PARTIALLY_PAID', 'UNPAID'],
      default: 'UNPAID',
      index: true,
    },
    notes: { type: String, trim: true },
    status: {
      type: String,
      enum: ['CONFIRMED', 'CANCELLED'],
      default: 'CONFIRMED',
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

SaleSchema.index({ saleDate: -1, paymentStatus: 1 });
SaleSchema.index({ customerId: 1, saleDate: -1 });
SaleSchema.index({ status: 1, saleDate: -1 });

export const Sale: Model<ISale> =
  mongoose.models.Sale || mongoose.model<ISale>('Sale', SaleSchema);

export default Sale;
