import { TaxType, PaymentStatus } from '@/types';

export interface LineGstInput {
  taxableAmount: number;
  gstRatePercent: number; // e.g. 18 for 18%
  taxType: TaxType;       // 'INTRA_STATE' or 'INTER_STATE'
}

export interface LineGstResult {
  taxableAmount: number;
  gstRatePercent: number;
  taxType: TaxType;
  cgstRatePercent: number;
  sgstRatePercent: number;
  igstRatePercent: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTaxAmount: number;
  lineTotalAmount: number;
}

export interface InvoiceTotalsInput {
  items: Array<{
    taxableAmount: number;
    gstRatePercent: number;
  }>;
  taxType: TaxType;
  paidAmount?: number;
}

export interface InvoiceTotalsResult {
  subtotalTaxableAmount: number;
  taxType: TaxType;
  totalCgstAmount: number;
  totalSgstAmount: number;
  totalIgstAmount: number;
  totalTaxAmount: number;
  rawTotalAmount: number;
  roundOffAmount: number;
  grandTotalAmount: number;
  paidAmount: number;
  balanceDueAmount: number;
  paymentStatus: PaymentStatus;
}

/**
 * Calculate GST for an individual line item.
 * 
 * INTRA_STATE (Kerala): CGST (Half rate) + SGST (Half rate)
 * INTER_STATE (Outside Kerala): IGST (Full rate)
 */
export function calculateLineGst(input: LineGstInput): LineGstResult {
  const { taxableAmount, gstRatePercent, taxType } = input;

  if (taxableAmount <= 0 || gstRatePercent <= 0) {
    return {
      taxableAmount: Math.max(0, taxableAmount),
      gstRatePercent: Math.max(0, gstRatePercent),
      taxType,
      cgstRatePercent: 0,
      sgstRatePercent: 0,
      igstRatePercent: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      totalTaxAmount: 0,
      lineTotalAmount: Math.max(0, taxableAmount),
    };
  }

  let cgstRatePercent = 0;
  let sgstRatePercent = 0;
  let igstRatePercent = 0;
  let cgstAmount = 0;
  let sgstAmount = 0;
  let igstAmount = 0;

  if (taxType === 'INTRA_STATE') {
    cgstRatePercent = gstRatePercent / 2;
    sgstRatePercent = gstRatePercent / 2;
    cgstAmount = Number(((taxableAmount * cgstRatePercent) / 100).toFixed(2));
    sgstAmount = Number(((taxableAmount * sgstRatePercent) / 100).toFixed(2));
  } else {
    igstRatePercent = gstRatePercent;
    igstAmount = Number(((taxableAmount * igstRatePercent) / 100).toFixed(2));
  }

  const totalTaxAmount = Number((cgstAmount + sgstAmount + igstAmount).toFixed(2));
  const lineTotalAmount = Number((taxableAmount + totalTaxAmount).toFixed(2));

  return {
    taxableAmount,
    gstRatePercent,
    taxType,
    cgstRatePercent,
    sgstRatePercent,
    igstRatePercent,
    cgstAmount,
    sgstAmount,
    igstAmount,
    totalTaxAmount,
    lineTotalAmount,
  };
}

/**
 * Calculate total amounts, tax breakdown, round-off, and payment status for an invoice.
 */
export function calculateInvoiceTotals(input: InvoiceTotalsInput): InvoiceTotalsResult {
  const { items, taxType, paidAmount = 0 } = input;

  let subtotalTaxableAmount = 0;
  let totalCgstAmount = 0;
  let totalSgstAmount = 0;
  let totalIgstAmount = 0;

  for (const item of items) {
    const lineGst = calculateLineGst({
      taxableAmount: item.taxableAmount,
      gstRatePercent: item.gstRatePercent,
      taxType,
    });

    subtotalTaxableAmount += lineGst.taxableAmount;
    totalCgstAmount += lineGst.cgstAmount;
    totalSgstAmount += lineGst.sgstAmount;
    totalIgstAmount += lineGst.igstAmount;
  }

  subtotalTaxableAmount = Number(subtotalTaxableAmount.toFixed(2));
  totalCgstAmount = Number(totalCgstAmount.toFixed(2));
  totalSgstAmount = Number(totalSgstAmount.toFixed(2));
  totalIgstAmount = Number(totalIgstAmount.toFixed(2));

  const totalTaxAmount = Number((totalCgstAmount + totalSgstAmount + totalIgstAmount).toFixed(2));
  const rawTotalAmount = Number((subtotalTaxableAmount + totalTaxAmount).toFixed(2));

  // Round off to nearest ₹ integer
  const roundedGrandTotal = Math.round(rawTotalAmount);
  const roundOffAmount = Number((roundedGrandTotal - rawTotalAmount).toFixed(2));
  const grandTotalAmount = roundedGrandTotal;

  // Payments and Balances
  const validPaidAmount = Math.max(0, Number(paidAmount.toFixed(2)));
  const balanceDueAmount = Number(Math.max(0, grandTotalAmount - validPaidAmount).toFixed(2));

  let paymentStatus: PaymentStatus = 'UNPAID';
  if (validPaidAmount >= grandTotalAmount && grandTotalAmount > 0) {
    paymentStatus = 'PAID';
  } else if (validPaidAmount > 0) {
    paymentStatus = 'PARTIALLY_PAID';
  }

  return {
    subtotalTaxableAmount,
    taxType,
    totalCgstAmount,
    totalSgstAmount,
    totalIgstAmount,
    totalTaxAmount,
    rawTotalAmount,
    roundOffAmount,
    grandTotalAmount,
    paidAmount: validPaidAmount,
    balanceDueAmount,
    paymentStatus,
  };
}
