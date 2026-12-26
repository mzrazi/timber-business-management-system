import type { PaymentMode, RateUnit, TaxType, TimberType, VolumeUnit } from '@/types';

export interface ApiCustomer {
  _id: string;
  name: string;
  phone: string;
  createdAt: string;
  outstandingDue?: number;
  secondaryPhone?: string;
  email?: string;
  gstin?: string;
  pan?: string;
  notes?: string;
  address?: { street?: string; city?: string; state?: string; stateCode?: string; pincode?: string };
}

export interface ApiInventory {
  _id: string;
  itemCode: string;
  woodType: string;
  timberType: TimberType;
  cutDimensions?: { thickness: number; width: number; length: number };
  logDimensions?: { dimensionValue: number; dimensionType: 'GIRTH' | 'DIAMETER'; dimensionUnit: 'INCHES' | 'CM'; length: number; lengthUnit: 'FEET' | 'METERS' };
  unitVolume: number;
  totalVolume: number;
  volumeUnit: VolumeUnit;
  quantity: number;
  lowStockThreshold: number;
  defaultSellingRate: number;
  rateUnit: RateUnit;
  purchaseCost?: number;
  location?: string;
  createdAt: string;
}

export interface ApiMovement {
  _id: string;
  itemId: ApiInventory;
  transactionType: string;
  quantityChange: number;
  quantityBefore: number;
  quantityAfter: number;
  volumeBefore: number;
  volumeAfter: number;
  reason?: string;
  referenceType: string;
  createdAt: string;
}

export interface ApiSaleItem {
  timberType: TimberType;
  itemDescription: string;
  quantity: number;
  unitVolume: number;
  totalVolume: number;
  volumeUnit?: VolumeUnit;
  rateUnit: RateUnit;
  unitRate: number;
  taxableAmount: number;
  gstRatePercent: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalAmount: number;
}

export interface ApiSale {
  _id: string;
  invoiceNumber: string;
  saleDate: string;
  customerId: ApiCustomer;
  customerSnapshot: ApiCustomer;
  businessSnapshot?: {
    businessName?: string; tagline?: string; phone?: string; gstin?: string; email?: string;
    address?: { line1?: string; city?: string; state?: string; stateCode?: string; pincode?: string };
    bankDetails?: { bankName?: string; accountName?: string; accountNumber?: string; ifscCode?: string; upiId?: string };
    termsAndConditions?: string[];
  };
  items: ApiSaleItem[];
  taxType: TaxType;
  subtotalTaxableAmount: number;
  totalCgstAmount: number;
  totalSgstAmount: number;
  totalIgstAmount: number;
  totalTaxAmount: number;
  roundOffAmount: number;
  grandTotalAmount: number;
  paidAmount: number;
  balanceDueAmount: number;
  paymentStatus: string;
}

export interface ApiPayment {
  _id: string;
  paymentNumber: string;
  paymentDate: string;
  paymentMode: PaymentMode;
  customerId: ApiCustomer;
  saleId?: string;
  invoiceNumber?: string;
  referenceNumber?: string;
  notes?: string;
  amount: number;
}

export interface ApiDues { customer: ApiCustomer; totalBilled: number; totalPaid: number; outstandingDue: number; unpaidSalesCount: number }
export interface ApiReport {
  totalPieces: number; totalVolumeCft: number; totalVolumeCbm: number; totalEstimatedValue: number;
  woodTypeBreakdown: { woodType: string; pieces: number; volumeCft: number; volumeCbm: number; estimatedValue: number }[];
  salesCount: number; totalTaxableAmount: number; totalTaxAmount: number; totalInvoicedAmount: number; sales: ApiSale[];
  totalCollected: number; paymentsCount: number; modeBreakdown: { mode: string; amount: number }[]; payments: ApiPayment[];
  totalStockInPieces: number; totalSoldPieces: number; totalDamagedPieces: number; transactionsCount: number; transactions: ApiMovement[];
}
