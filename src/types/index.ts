/**
 * Core Domain Types for Timber Business Management System
 */

export type TimberType = 'CUT_TIMBER' | 'RAW_LOG';

export type WoodType =
  | 'TEAK'
  | 'ANJILI'
  | 'MAHOGANY'
  | 'ACACIA'
  | 'JACKFRUIT'
  | 'ROSEWOOD'
  | 'PINEWOOD'
  | 'OTHER'
  | string;

export type RateUnit = 'PER_CFT' | 'PER_PIECE' | 'PER_CBM';

export type VolumeUnit = 'CFT' | 'CBM';

export type TransactionType =
  | 'STOCK_IN'
  | 'SALE'
  | 'ADJUSTMENT_ADD'
  | 'ADJUSTMENT_SUB'
  | 'DAMAGED_LOST'
  | 'SALE_RETURN';

export type TaxType = 'INTRA_STATE' | 'INTER_STATE';

export type PaymentStatus = 'PAID' | 'PARTIALLY_PAID' | 'UNPAID';

export type PaymentMode =
  | 'CASH'
  | 'UPI_GPAY_PHONEPE'
  | 'BANK_TRANSFER'
  | 'CHEQUE'
  | 'OTHER';

export type UserRole = 'owner' | 'partner' | 'staff';

export interface CutTimberDimensions {
  thickness: number; // In inches
  width: number;     // In inches
  length: number;    // In feet
}

export interface RawLogDimensions {
  girthOrDiameter: number;               // In inches or cm
  dimensionType: 'GIRTH' | 'DIAMETER';   // Girth (ചുറ്റളവ്) or Diameter (വ്യാസം)
  length: number;                        // In feet or meters
}
