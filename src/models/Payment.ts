import mongoose, { Schema, Document, Model } from 'mongoose';
import { PaymentMode } from '@/types';

export interface IPayment extends Document {
  paymentNumber: string;         // e.g. "PAY-0001"
  customerId: mongoose.Types.ObjectId;
  saleId?: mongoose.Types.ObjectId; // Linked Sale if payment is against an invoice
  invoiceNumber?: string;        // Snapshot of invoice number for fast display
  
  amount: number;                // Payment in INR ₹
  paymentDate: Date;
  paymentMode: PaymentMode;      // 'CASH' | 'UPI_GPAY_PHONEPE' | 'BANK_TRANSFER' | 'CHEQUE' | 'OTHER'
  referenceNumber?: string;      // UTR / Transaction ID / Cheque #
  notes?: string;
  
  createdBy?: mongoose.Types.ObjectId; // User who recorded the payment
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    paymentNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true,
    },
    saleId: {
      type: Schema.Types.ObjectId,
      ref: 'Sale',
      index: true,
    },
    invoiceNumber: {
      type: String,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    paymentDate: {
      type: Date,
      default: Date.now,
      required: true,
    },
    paymentMode: {
      type: String,
      enum: ['CASH', 'UPI_GPAY_PHONEPE', 'BANK_TRANSFER', 'CHEQUE', 'OTHER'],
      default: 'CASH',
      required: true,
    },
    referenceNumber: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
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

PaymentSchema.index({ customerId: 1, paymentDate: -1 });
PaymentSchema.index({ saleId: 1 });

export const Payment: Model<IPayment> =
  mongoose.models.Payment || mongoose.model<IPayment>('Payment', PaymentSchema);

export default Payment;
