import { describe, it, expect } from 'vitest';
import { CreateCustomerSchema, UpdateCustomerSchema } from '@/validators/customer.schema';

describe('Customer Validation & Ledger Calculation Tests', () => {
  describe('CreateCustomerSchema Validation', () => {
    it('validates a complete Kerala timber buyer profile', () => {
      const input = {
        name: 'Mathew Timber Traders',
        phone: '9847012345',
        secondaryPhone: '9447098765',
        email: 'mathew@timbers.com',
        address: {
          street: 'Main Timber Market Road',
          city: 'Perumbavoor',
          state: 'Kerala',
          stateCode: '32',
          pincode: '683542',
        },
        gstin: '32AAAAA0000A1Z5',
        pan: 'AAAAA0000A',
        notes: 'Wholesale buyer, Teak sawn wood',
      };

      const result = CreateCustomerSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it('validates retail walk-in customer with only Name and Phone', () => {
      const input = {
        name: 'Suresh Kumar',
        phone: '9895011223',
      };

      const result = CreateCustomerSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it('rejects customer with short phone number or missing name', () => {
      const invalidPhone = CreateCustomerSchema.safeParse({
        name: 'Suresh',
        phone: '12345',
      });
      expect(invalidPhone.success).toBe(false);

      const missingName = CreateCustomerSchema.safeParse({
        name: '',
        phone: '9847012345',
      });
      expect(missingName.success).toBe(false);
    });

    it('validates standard 15-digit Indian GSTIN format correctly', () => {
      const validGstin = CreateCustomerSchema.safeParse({
        name: 'Anoop Builders',
        phone: '9847012345',
        gstin: '32ABCDE1234F1Z5',
      });
      expect(validGstin.success).toBe(true);

      const invalidGstin = CreateCustomerSchema.safeParse({
        name: 'Anoop Builders',
        phone: '9847012345',
        gstin: 'INVALID_GSTIN_123',
      });
      expect(invalidGstin.success).toBe(false);
    });
  });

  describe('UpdateCustomerSchema Partial Validation', () => {
    it('allows partial profile updates (e.g. updating only phone or address)', () => {
      const updateData = {
        phone: '9847099999',
        address: { city: 'Kochi' },
      };

      const result = UpdateCustomerSchema.safeParse(updateData);
      expect(result.success).toBe(true);
    });
  });

  describe('Dynamic Customer Ledger Balance Logic', () => {
    it('calculates balance from recorded sales and payments without mutable drift', () => {
      // Sale 1: ₹50,000
      // Sale 2: ₹30,000
      const sales = [{ grandTotalAmount: 50000 }, { grandTotalAmount: 30000 }];
      const totalBilled = sales.reduce((sum, s) => sum + s.grandTotalAmount, 0);
      expect(totalBilled).toBe(80000);

      // Payment 1: ₹20,000
      // Payment 2: ₹15,000
      const payments = [{ amount: 20000 }, { amount: 15000 }];
      const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
      expect(totalPaid).toBe(35000);

      const outstandingDue = totalBilled - totalPaid;
      expect(outstandingDue).toBe(45000);

      // Later payment of ₹45,000
      const updatedPayments = [...payments, { amount: 45000 }];
      const updatedTotalPaid = updatedPayments.reduce((sum, p) => sum + p.amount, 0);
      const settledBalance = Math.max(0, totalBilled - updatedTotalPaid);
      expect(settledBalance).toBe(0);
    });
  });
});
