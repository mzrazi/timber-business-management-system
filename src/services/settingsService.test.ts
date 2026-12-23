import { describe, it, expect } from 'vitest';
import { UpdateBusinessSettingsSchema } from '@/validators/settings.schema';
import { numberToIndianWords } from '@/lib/utils';

describe('Settings Validation & Number to Words Tests', () => {
  describe('UpdateBusinessSettingsSchema Validation', () => {
    it('validates a complete business settings configuration', () => {
      const input = {
        businessName: 'Royal Timber Traders',
        tradeName: 'Royal Timbers',
        tagline: 'Quality Kerala Sawn Wood & Logs',
        address: {
          line1: 'Near Depot Junction, Main Road',
          city: 'Perumbavoor',
          state: 'Kerala',
          stateCode: '32',
          pincode: '683542',
        },
        phone: '9847012345',
        alternatePhone: '9447012345',
        email: 'info@royaltimbers.com',
        gstin: '32AAAAA0000A1Z5',
        pan: 'AAAAA0000A',
        invoicePrefix: 'INV-',
        defaultGstRate: 18,
        bankDetails: {
          bankName: 'State Bank of India',
          accountName: 'Royal Timber Traders',
          accountNumber: '12345678901',
          ifscCode: 'SBIN0001234',
          branchName: 'Perumbavoor Branch',
          upiId: 'royaltimbers@upi',
        },
        termsAndConditions: [
          'Goods once sold will not be taken back without inspection.',
          'Payment due within 15 days.',
        ],
      };

      const result = UpdateBusinessSettingsSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it('rejects invalid GSTIN format in settings', () => {
      const input = {
        businessName: 'Test Timbers',
        address: { line1: 'Market Road', city: 'Kochi' },
        phone: '9847000000',
        gstin: 'INVALID_GST_NUMBER',
      };

      const result = UpdateBusinessSettingsSchema.safeParse(input);
      expect(result.success).toBe(false);
    });
  });

  describe('Indian Rupee Number to Words Converter', () => {
    it('converts amounts into Indian numbering words correctly', () => {
      expect(numberToIndianWords(59000)).toBe('Fifty-Nine Thousand Rupees Only');
      expect(numberToIndianWords(125000)).toBe('One Lakh Twenty-Five Thousand Rupees Only');
      expect(numberToIndianWords(1500000)).toBe('Fifteen Lakh Rupees Only');
      expect(numberToIndianWords(25000000)).toBe('Two Crore Fifty Lakh Rupees Only');
      expect(numberToIndianWords(0)).toBe('Zero Rupees Only');
      expect(numberToIndianWords(null)).toBe('Zero Rupees Only');
    });
  });
});
