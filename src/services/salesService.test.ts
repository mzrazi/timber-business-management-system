import { describe, it, expect } from 'vitest';
import { CreateSaleSchema } from '@/validators/sale.schema';
import { calculateLineGst, calculateInvoiceTotals } from '@/lib/calculations/gst';

describe('Sales Engine & Checkout Tests', () => {
  describe('CreateSaleSchema Validation', () => {
    it('validates a valid checkout input payload', () => {
      const input = {
        customerId: '64f1a2b3c4d5e6f7a8b9c0d1',
        taxType: 'INTRA_STATE' as const,
        items: [
          {
            itemId: '64f1a2b3c4d5e6f7a8b9c0d2',
            quantity: 20,
            unitRate: 1850,
            gstRatePercent: 18,
          },
        ],
        initialPaymentAmount: 20000,
        paymentMode: 'CASH' as const,
        notes: 'Delivery to site',
      };

      const result = CreateSaleSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it('rejects sale with empty items array', () => {
      const input = {
        customerId: '64f1a2b3c4d5e6f7a8b9c0d1',
        taxType: 'INTRA_STATE' as const,
        items: [],
      };

      const result = CreateSaleSchema.safeParse(input);
      expect(result.success).toBe(false);
    });

    it('rejects sale with zero or negative item quantity', () => {
      const input = {
        customerId: '64f1a2b3c4d5e6f7a8b9c0d1',
        taxType: 'INTRA_STATE' as const,
        items: [
          {
            itemId: '64f1a2b3c4d5e6f7a8b9c0d2',
            quantity: 0,
            unitRate: 1850,
          },
        ],
      };

      const result = CreateSaleSchema.safeParse(input);
      expect(result.success).toBe(false);
    });
  });

  describe('Sales Calculation & Stock Integrity Logic', () => {
    it('calculates line item GST and taxable amounts for multi-item checkout', () => {
      // Item 1: Taxable ₹20,000 @ 18% GST (Intra-state)
      const line1 = calculateLineGst({
        taxableAmount: 20000,
        gstRatePercent: 18,
        taxType: 'INTRA_STATE',
      });
      expect(line1.cgstAmount).toBe(1800);
      expect(line1.sgstAmount).toBe(1800);
      expect(line1.totalTaxAmount).toBe(3600);
      expect(line1.lineTotalAmount).toBe(23600);

      // Item 2: Taxable ₹30,000 @ 18% GST (Intra-state)
      const line2 = calculateLineGst({
        taxableAmount: 30000,
        gstRatePercent: 18,
        taxType: 'INTRA_STATE',
      });
      expect(line2.cgstAmount).toBe(2700);
      expect(line2.sgstAmount).toBe(2700);
      expect(line2.totalTaxAmount).toBe(5400);
      expect(line2.lineTotalAmount).toBe(35400);

      // Grand Total = 23,600 + 35,400 = 59,000
      const invoiceTotals = calculateInvoiceTotals({
        items: [
          { taxableAmount: 20000, gstRatePercent: 18 },
          { taxableAmount: 30000, gstRatePercent: 18 },
        ],
        taxType: 'INTRA_STATE',
        paidAmount: 25000,
      });

      expect(invoiceTotals.subtotalTaxableAmount).toBe(50000);
      expect(invoiceTotals.totalTaxAmount).toBe(9000);
      expect(invoiceTotals.grandTotalAmount).toBe(59000);
      expect(invoiceTotals.paidAmount).toBe(25000);
      expect(invoiceTotals.balanceDueAmount).toBe(34000);
      expect(invoiceTotals.paymentStatus).toBe('PARTIALLY_PAID');
    });

    it('handles Full Payment and Pay Later scenarios accurately', () => {
      // Full Payment (Paid = Grand Total)
      const fullPaid = calculateInvoiceTotals({
        items: [{ taxableAmount: 50000, gstRatePercent: 18 }],
        taxType: 'INTRA_STATE',
        paidAmount: 59000,
      });
      expect(fullPaid.balanceDueAmount).toBe(0);
      expect(fullPaid.paymentStatus).toBe('PAID');

      // Pay Later (Paid = 0)
      const payLater = calculateInvoiceTotals({
        items: [{ taxableAmount: 50000, gstRatePercent: 18 }],
        taxType: 'INTRA_STATE',
        paidAmount: 0,
      });
      expect(payLater.balanceDueAmount).toBe(59000);
      expect(payLater.paymentStatus).toBe('UNPAID');
    });
  });
});
