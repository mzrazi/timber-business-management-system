import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICustomer extends Document {
  name: string;                   // Customer / Business Name (e.g. "Mathew Builders")
  phone: string;                  // Primary phone number
  secondaryPhone?: string;        // Optional alternate contact
  email?: string;                 // Optional email
  address?: {
    street?: string;
    city?: string;
    state?: string;               // Default: "Kerala"
    stateCode?: string;           // Default: "32"
    pincode?: string;
  };
  gstin?: string;                 // e.g. "32AAAAA0000A1Z5" (optional)
  pan?: string;                   // Optional PAN
  notes?: string;                 // Customer preferences, credit terms, etc.
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    name: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      index: true,
    },
    secondaryPhone: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    address: {
      street: { type: String, trim: true },
      city: { type: String, trim: true },
      state: { type: String, trim: true, default: 'Kerala' },
      stateCode: { type: String, trim: true, default: '32' },
      pincode: { type: String, trim: true },
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      index: true,
    },
    pan: {
      type: String,
      trim: true,
      uppercase: true,
    },
    notes: {
      type: String,
      trim: true,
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

CustomerSchema.index({ name: 'text', phone: 'text', gstin: 'text' });

export const Customer: Model<ICustomer> =
  mongoose.models.Customer || mongoose.model<ICustomer>('Customer', CustomerSchema);

export default Customer;
