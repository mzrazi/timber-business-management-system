import { describe, it, expect } from 'vitest';
import { RecordPaymentSchema } from '@/validators/payment.schema';

describe('Payment Service & Dues Reconciliation Tests', () => {
  describe('RecordPaymentSchema Validation', () => {
    it('validates a valid customer payment payload', () => {
      const input = {
        customerId: '64f1a2b3c4d5e6f7a8b9c0d1',
        saleId: '64f1a2b3c4d5e6f7a8b9c0d2',
        amount: 15000,
        paymentMode: 'UPI_GPAY_PHONEPE' as const,
        referenceNumber: 'UPI/1234567890',
        notes: 'Part payment received via GPay',
      };

      const result = RecordPaymentSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it('rejects payment with zero or negative amount', () => {
      const zeroAmount = RecordPaymentSchema.safeParse({
        customerId: '64f1a2b3c4d5e6f7a8b9c0d1',
        amount: 0,
      });
      expect(zeroAmount.success).toBe(false);

      const negativeAmount = RecordPaymentSchema.safeParse({
        customerId: '64f1a2b3c4d5e6f7a8b9c0d1',
        amount: -500,
      });
      expect(negativeAmount.success).toBe(false);
    });

    it('rejects payment with missing customerId', () => {
      const missingCust = RecordPaymentSchema.safeParse({
        customerId: '',
        amount: 5000,
      });
      expect(missingCust.success).toBe(false);
    });
  });

  describe('Multi-stage Payment Reconciliation Scenarios', () => {
    it('reconciles multi-stage payment installments accurately: ₹50,000 Sale -> ₹20,000 -> ₹10,000 -> ₹20,000 settled', () => {
      const saleGrandTotal = 50000;
      let paidTotal = 0;
      let balanceDue = saleGrandTotal;
      let paymentStatus: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' = 'UNPAID';

      // Step 1: Initial Payment at Sale = ₹20,000
      const payment1 = 20000;
      paidTotal += payment1;
      balanceDue = Math.max(0, saleGrandTotal - paidTotal);
      paymentStatus = balanceDue === 0 ? 'PAID' : 'PARTIALLY_PAID';

      expect(paidTotal).toBe(20000);
      expect(balanceDue).toBe(30000);
      expect(paymentStatus).toBe('PARTIALLY_PAID');

      // Step 2: Installment 2 = ₹10,000
      const payment2 = 10000;
      paidTotal += payment2;
      balanceDue = Math.max(0, saleGrandTotal - paidTotal);
      paymentStatus = balanceDue === 0 ? 'PAID' : 'PARTIALLY_PAID';

      expect(paidTotal).toBe(30000);
      expect(balanceDue).toBe(20000);
      expect(paymentStatus).toBe('PARTIALLY_PAID');

      // Step 3: Installment 3 = ₹20,000 (Full Settlement)
      const payment3 = 20000;
      paidTotal += payment3;
      balanceDue = Math.max(0, saleGrandTotal - paidTotal);
      paymentStatus = balanceDue === 0 ? 'PAID' : 'PARTIALLY_PAID';

      expect(paidTotal).toBe(50000);
      expect(balanceDue).toBe(0);
      expect(paymentStatus).toBe('PAID');
    });

    it('aggregates customer dues dynamically across multiple invoices and payments', () => {
      // Customer has 2 invoices:
      // Invoice 1: ₹35,000
      // Invoice 2: ₹25,000
      // Total Billed = ₹60,000
      const customerInvoices = [35000, 25000];
      const totalBilled = customerInvoices.reduce((acc, val) => acc + val, 0);

      // Payments received:
      // Payment 1: ₹15,000
      // Payment 2: ₹20,000
      // Total Paid = ₹35,000
      const customerPayments = [15000, 20000];
      const totalPaid = customerPayments.reduce((acc, val) => acc + val, 0);

      const netOutstandingDue = totalBilled - totalPaid;
      expect(totalBilled).toBe(60000);
      expect(totalPaid).toBe(35000);
      expect(netOutstandingDue).toBe(25000);
    });
  });
});
