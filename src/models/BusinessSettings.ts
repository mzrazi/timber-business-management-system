import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IBusinessSettings extends Document {
  businessName: string;          // e.g. "Timber Traders"
  tradeName?: string;
  tagline?: string;
  address: {
    line1: string;
    line2?: string;
    city: string;
    state: string;               // Default: "Kerala"
    stateCode: string;           // Default: "32"
    pincode: string;
  };
  phone: string;
  alternatePhone?: string;
  email?: string;
  gstin?: string;                // Business GSTIN
  pan?: string;
  
  // Invoicing Configuration
  invoicePrefix: string;         // Default: "INV-"
  nextInvoiceNumber: number;     // Sequential counter (e.g. 1 -> INV-0001)
  defaultGstRate: number;        // Default 18 (TO_BE_CONFIRMED)
  
  bankDetails?: {
    bankName?: string;
    accountName?: string;
    accountNumber?: string;
    ifscCode?: string;
    branchName?: string;
    upiId?: string;
  };
  
  termsAndConditions?: string[];
  updatedAt: Date;
}

const BusinessSettingsSchema = new Schema<IBusinessSettings>(
  {
    businessName: {
      type: String,
      required: true,
      default: 'Business profile',
      trim: true,
    },
    tradeName: { type: String, trim: true },
    tagline: { type: String, trim: true },
    address: {
      line1: { type: String, default: '' },
      line2: { type: String },
      city: { type: String, default: '' },
      state: { type: String, default: 'Kerala' },
      stateCode: { type: String, default: '32' },
      pincode: { type: String, default: '' },
    },
    phone: { type: String, default: '' },
    alternatePhone: { type: String },
    email: { type: String },
    gstin: { type: String, uppercase: true },
    pan: { type: String, uppercase: true },
    invoicePrefix: { type: String, default: 'INV-' },
    nextInvoiceNumber: { type: Number, default: 1, min: 1 },
    defaultGstRate: { type: Number, default: 18, min: 0 },
    bankDetails: {
      bankName: { type: String },
      accountName: { type: String },
      accountNumber: { type: String },
      ifscCode: { type: String },
      branchName: { type: String },
      upiId: { type: String },
    },
    termsAndConditions: {
      type: [String],
      default: [
        'Goods once sold will not be taken back without prior inspection.',
        'Volume measurements are based on standard timber depot formulas.',
        'Payment terms as agreed upon invoice generation.',
      ],
    },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
  }
);

export const BusinessSettings: Model<IBusinessSettings> =
  mongoose.models.BusinessSettings ||
  mongoose.model<IBusinessSettings>('BusinessSettings', BusinessSettingsSchema);

export default BusinessSettings;
