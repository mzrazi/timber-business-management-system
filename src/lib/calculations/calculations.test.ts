import { describe, it, expect } from 'vitest';
import { calculateCutTimberVolume, calculateCutTimberPrice } from './cutTimber';
import { calculateRawLogVolume, calculateRawLogPrice } from './rawLogs';
import { calculateLineGst, calculateInvoiceTotals } from './gst';

describe('Timber Calculations Test Suite', () => {
  describe('Cut Timber Volume & Price', () => {
    it('calculates single piece cut timber volume correctly: 2" x 4" x 12\' = 0.6667 CFT', () => {
      const result = calculateCutTimberVolume({
        thickness: 2,
        width: 4,
        length: 12,
        quantity: 1,
      });

      // (2 * 4 * 12) / 144 = 96 / 144 = 0.6667
      expect(result.unitVolumeCft).toBe(0.6667);
      expect(result.totalVolumeCft).toBe(0.667);
      expect(result.quantity).toBe(1);
    });

    it('calculates multi-piece volume correctly: 10 pieces of 3" x 6" x 10\'', () => {
      const result = calculateCutTimberVolume({
        thickness: 3,
        width: 6,
        length: 10,
        quantity: 10,
      });

      // (3 * 6 * 10) / 144 = 180 / 144 = 1.25 CFT each * 10 = 12.500 CFT
      expect(result.unitVolumeCft).toBe(1.25);
      expect(result.totalVolumeCft).toBe(12.5);
      expect(result.quantity).toBe(10);
    });

    it('calculates price based on PER_CFT rate: 12.5 CFT @ ₹1,500/CFT = ₹18,750', () => {
      const result = calculateCutTimberPrice({
        thickness: 3,
        width: 6,
        length: 10,
        quantity: 10,
        unitRate: 1500,
        rateUnit: 'PER_CFT',
      });

      expect(result.totalVolumeCft).toBe(12.5);
      expect(result.taxableAmount).toBe(18750);
    });

    it('calculates price based on PER_PIECE rate: 10 pieces @ ₹500/piece = ₹5,000', () => {
      const result = calculateCutTimberPrice({
        thickness: 3,
        width: 6,
        length: 10,
        quantity: 10,
        unitRate: 500,
        rateUnit: 'PER_PIECE',
      });

      expect(result.taxableAmount).toBe(5000);
    });

    it('handles zero or negative dimensions safely', () => {
      const result = calculateCutTimberVolume({
        thickness: 0,
        width: 4,
        length: 10,
      });
      expect(result.unitVolumeCft).toBe(0);
      expect(result.totalVolumeCft).toBe(0);
    });
  });

  describe('Raw Logs Volume & Price', () => {
    it('calculates Hoppus Quarter-Girth volume: 48" Girth, 10\' Length = 10.000 CFT', () => {
      const result = calculateRawLogVolume({
        dimensionValue: 48,
        dimensionType: 'GIRTH',
        dimensionUnit: 'INCHES',
        length: 10,
        lengthUnit: 'FEET',
        quantity: 1,
        formula: 'HOPPUS_QUARTER_GIRTH',
      });

      // (48/4)^2 * 10 / 144 = 12^2 * 10 / 144 = 144 * 10 / 144 = 10 CFT
      expect(result.unitVolumeCft).toBe(10);
      expect(result.totalVolumeCft).toBe(10);
    });

    it('calculates multiple raw logs total volume: 5 logs of 60" Girth, 12\' Length', () => {
      const result = calculateRawLogVolume({
        dimensionValue: 60,
        dimensionType: 'GIRTH',
        dimensionUnit: 'INCHES',
        length: 12,
        lengthUnit: 'FEET',
        quantity: 5,
        formula: 'HOPPUS_QUARTER_GIRTH',
      });

      // (60/4)^2 * 12 / 144 = 225 * 12 / 144 = 18.75 CFT each * 5 = 93.75 CFT
      expect(result.unitVolumeCft).toBe(18.75);
      expect(result.totalVolumeCft).toBe(93.75);
    });

    it('calculates raw log price @ ₹2,200/CFT', () => {
      const result = calculateRawLogPrice({
        dimensionValue: 48,
        dimensionType: 'GIRTH',
        dimensionUnit: 'INCHES',
        length: 10,
        lengthUnit: 'FEET',
        quantity: 2,
        unitRate: 2200,
        rateUnit: 'PER_CFT',
      });

      // 20 CFT * 2200 = 44,000
      expect(result.totalVolumeCft).toBe(20);
      expect(result.taxableAmount).toBe(44000);
    });

    it('calculates Metric Cylindrical Volume in m³', () => {
      const result = calculateRawLogVolume({
        dimensionValue: 50, // 50 cm diameter = 0.5 m
        dimensionType: 'DIAMETER',
        dimensionUnit: 'CM',
        length: 4, // 4 meters
        lengthUnit: 'METERS',
        quantity: 1,
        formula: 'METRIC_CYLINDER',
      });

      // Area = pi * (0.25)^2 = 0.19635 * 4 = 0.7854 m³
      expect(result.unitVolumeCbm).toBeCloseTo(0.7854, 2);
    });
  });

  describe('GST Engine & Invoice Totals', () => {
    it('calculates Kerala Intra-State GST: 18% split into 9% CGST + 9% SGST', () => {
      const result = calculateLineGst({
        taxableAmount: 10000,
        gstRatePercent: 18,
        taxType: 'INTRA_STATE',
      });

      expect(result.cgstAmount).toBe(900);
      expect(result.sgstAmount).toBe(900);
      expect(result.igstAmount).toBe(0);
      expect(result.totalTaxAmount).toBe(1800);
      expect(result.lineTotalAmount).toBe(11800);
    });

    it('calculates Inter-State IGST: 18% full IGST', () => {
      const result = calculateLineGst({
        taxableAmount: 10000,
        gstRatePercent: 18,
        taxType: 'INTER_STATE',
      });

      expect(result.cgstAmount).toBe(0);
      expect(result.sgstAmount).toBe(0);
      expect(result.igstAmount).toBe(1800);
      expect(result.totalTaxAmount).toBe(1800);
      expect(result.lineTotalAmount).toBe(11800);
    });

    it('calculates invoice grand total, round-off, and payment balance', () => {
      const totals = calculateInvoiceTotals({
        items: [
          { taxableAmount: 25000, gstRatePercent: 18 },
          { taxableAmount: 15000, gstRatePercent: 18 },
        ],
        taxType: 'INTRA_STATE',
        paidAmount: 20000,
      });

      // Subtotal = 40,000; Tax = 7,200; Grand Total = 47,200; Paid = 20,000; Balance = 27,200
      expect(totals.subtotalTaxableAmount).toBe(40000);
      expect(totals.totalCgstAmount).toBe(3600);
      expect(totals.totalSgstAmount).toBe(3600);
      expect(totals.grandTotalAmount).toBe(47200);
      expect(totals.paidAmount).toBe(20000);
      expect(totals.balanceDueAmount).toBe(27200);
      expect(totals.paymentStatus).toBe('PARTIALLY_PAID');
    });

    it('correctly tags fully paid and unpaid statuses', () => {
      const fullPaid = calculateInvoiceTotals({
        items: [{ taxableAmount: 10000, gstRatePercent: 18 }],
        taxType: 'INTRA_STATE',
        paidAmount: 11800,
      });
      expect(fullPaid.paymentStatus).toBe('PAID');
      expect(fullPaid.balanceDueAmount).toBe(0);

      const unpaid = calculateInvoiceTotals({
        items: [{ taxableAmount: 10000, gstRatePercent: 18 }],
        taxType: 'INTRA_STATE',
        paidAmount: 0,
      });
      expect(unpaid.paymentStatus).toBe('UNPAID');
      expect(unpaid.balanceDueAmount).toBe(11800);
    });
  });
});
