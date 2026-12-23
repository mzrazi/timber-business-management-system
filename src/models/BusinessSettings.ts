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
      default: 'Timber Traders',
      trim: true,
    },
    tradeName: { type: String, trim: true },
    tagline: { type: String, trim: true, default: 'Wholesale & Retail Timber Depot' },
    address: {
      line1: { type: String, default: 'Main Timber Market' },
      line2: { type: String },
      city: { type: String, default: 'Perumbavoor' },
      state: { type: String, default: 'Kerala' },
      stateCode: { type: String, default: '32' },
      pincode: { type: String, default: '683542' },
    },
    phone: { type: String, default: '9847000000' },
    alternatePhone: { type: String },
    email: { type: String },
    gstin: { type: String, uppercase: true, default: '32AAAAA0000A1Z5' },
    pan: { type: String, uppercase: true },
    invoicePrefix: { type: String, default: 'INV-' },
    nextInvoiceNumber: { type: Number, default: 1, min: 1 },
    defaultGstRate: { type: Number, default: 18, min: 0 },
    bankDetails: {
      bankName: { type: String, default: 'State Bank of India' },
      accountName: { type: String, default: 'Timber Traders' },
      accountNumber: { type: String, default: '12345678901' },
      ifscCode: { type: String, default: 'SBIN0001234' },
      branchName: { type: String, default: 'Perumbavoor Branch' },
      upiId: { type: String, default: 'timbertraders@upi' },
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
