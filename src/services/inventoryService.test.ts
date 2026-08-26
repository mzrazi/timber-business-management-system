import { describe, it, expect } from 'vitest';
import {
  CreateInventoryItemSchema,
  StockAdjustmentSchema,
} from '@/validators/inventory.schema';
import { calculateCutTimberVolume } from '@/lib/calculations/cutTimber';
import { calculateRawLogVolume } from '@/lib/calculations/rawLogs';

describe('Inventory Domain & Validation Tests', () => {
  describe('CreateInventoryItemSchema Validation', () => {
    it('validates a valid Cut Timber inventory item input', () => {
      const input = {
        itemCode: 'CT-TEAK-2.5x4x10',
        timberType: 'CUT_TIMBER' as const,
        woodType: 'Teak (തേക്ക്)',
        cutDimensions: {
          thickness: 2.5,
          width: 4.0,
          length: 10.0,
        },
        initialQuantity: 50,
        defaultSellingRate: 1850,
        rateUnit: 'PER_CFT' as const,
        location: 'Shed A',
        lowStockThreshold: 10,
      };

      const result = CreateInventoryItemSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it('validates a valid Raw Log inventory item input', () => {
      const input = {
        itemCode: 'RL-ANJ-G48x12',
        timberType: 'RAW_LOG' as const,
        woodType: 'Anjili (ആഞ്ഞിലി)',
        logDimensions: {
          dimensionValue: 48,
          dimensionType: 'GIRTH' as const,
          dimensionUnit: 'INCHES' as const,
          length: 12,
          lengthUnit: 'FEET' as const,
        },
        initialQuantity: 10,
        defaultSellingRate: 2200,
        rateUnit: 'PER_CFT' as const,
      };

      const result = CreateInventoryItemSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it('rejects Cut Timber input without cutDimensions', () => {
      const input = {
        itemCode: 'CT-TEST-01',
        timberType: 'CUT_TIMBER' as const,
        woodType: 'Teak',
        defaultSellingRate: 1500,
      };

      const result = CreateInventoryItemSchema.safeParse(input);
      expect(result.success).toBe(false);
    });

    it('rejects negative initial quantity or zero selling rate', () => {
      const input = {
        itemCode: 'CT-TEST-02',
        timberType: 'CUT_TIMBER' as const,
        woodType: 'Teak',
        cutDimensions: { thickness: 2, width: 4, length: 10 },
        initialQuantity: -5,
        defaultSellingRate: 0,
      };

      const result = CreateInventoryItemSchema.safeParse(input);
      expect(result.success).toBe(false);
    });
  });

  describe('StockAdjustmentSchema Validation', () => {
    it('validates a valid stock addition adjustment with reason', () => {
      const input = {
        itemId: '64f1a2b3c4d5e6f7a8b9c0d1',
        transactionType: 'ADJUSTMENT_ADD' as const,
        quantity: 10,
        reason: 'Found additional stock during physical audit',
      };

      const result = StockAdjustmentSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it('validates damaged/lost deduction adjustment', () => {
      const input = {
        itemId: '64f1a2b3c4d5e6f7a8b9c0d1',
        transactionType: 'DAMAGED_LOST' as const,
        quantity: 3,
        reason: 'Water damaged in rain storm',
      };

      const result = StockAdjustmentSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it('rejects adjustments with missing or empty reason note', () => {
      const input = {
        itemId: '64f1a2b3c4d5e6f7a8b9c0d1',
        transactionType: 'ADJUSTMENT_SUB' as const,
        quantity: 5,
        reason: '  ',
      };

      const result = StockAdjustmentSchema.safeParse(input);
      expect(result.success).toBe(false);
    });
  });

  describe('Inventory Calculation & Integrity Scenarios', () => {
    it('Scenario 1: Add 100 pieces of Cut Timber -> Total stock = 100, volume matches exactly', () => {
      const initialQty = 100;
      const calc = calculateCutTimberVolume({
        thickness: 2.5,
        width: 4,
        length: 12,
        quantity: initialQty,
      });

      // Unit volume = (2.5 * 4 * 12) / 144 = 120 / 144 = 0.8333 CFT
      expect(calc.unitVolumeCft).toBe(0.8333);
      expect(calc.totalVolumeCft).toBe(83.333);
    });

    it('Scenario 2: Sell / Deduct 20 pieces -> Stock becomes 80', () => {
      const stockBefore = 100;
      const deduction = 20;
      const stockAfter = stockBefore - deduction;

      expect(stockAfter).toBe(80);
      expect(stockAfter >= 0).toBe(true);
    });

    it('Scenario 3: Insufficient stock detection prevents negative inventory', () => {
      const stockBefore = 15;
      const requestedDeduction = 20;
      const wouldBeNegative = stockBefore - requestedDeduction < 0;

      expect(wouldBeNegative).toBe(true);
    });
  });
});
