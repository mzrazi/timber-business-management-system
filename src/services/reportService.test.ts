import { describe, it, expect } from 'vitest';

describe('Business Reports & Analytics Logic Tests', () => {
  describe('Inventory Valuation Aggregation Logic', () => {
    it('aggregates total timber pieces, total volume in CFT, and valuation across species', () => {
      const items = [
        {
          woodType: 'Teak (തേക്ക്)',
          quantity: 25,
          unitVolume: 2.5,
          totalVolume: 62.5,
          rateUnit: 'PER_CFT',
          defaultSellingRate: 1850,
        },
        {
          woodType: 'Teak (തേക്ക്)',
          quantity: 15,
          unitVolume: 3.0,
          totalVolume: 45.0,
          rateUnit: 'PER_CFT',
          defaultSellingRate: 1900,
        },
        {
          woodType: 'Anjili (ആഞ്ഞിലി)',
          quantity: 10,
          unitVolume: 5.0,
          totalVolume: 50.0,
          rateUnit: 'PER_CFT',
          defaultSellingRate: 950,
        },
      ];

      let totalPieces = 0;
      let totalVolumeCft = 0;
      let totalValuation = 0;
      const speciesMap = new Map<string, { pieces: number; volume: number; val: number }>();

      for (const item of items) {
        totalPieces += item.quantity;
        totalVolumeCft += item.totalVolume;
        const val = item.totalVolume * item.defaultSellingRate;
        totalValuation += val;

        const cur = speciesMap.get(item.woodType) || { pieces: 0, volume: 0, val: 0 };
        cur.pieces += item.quantity;
        cur.volume += item.totalVolume;
        cur.val += val;
        speciesMap.set(item.woodType, cur);
      }

      expect(totalPieces).toBe(50);
      expect(totalVolumeCft).toBe(157.5);
      expect(totalValuation).toBe(62.5 * 1850 + 45.0 * 1900 + 50.0 * 950);

      const teakStats = speciesMap.get('Teak (തേക്ക്)');
      expect(teakStats?.pieces).toBe(40);
      expect(teakStats?.volume).toBe(107.5);
    });
  });

  describe('Payment Mode Collections Aggregation Logic', () => {
    it('groups payment collections by payment mode (Cash, UPI, Bank)', () => {
      const payments = [
        { amount: 15000, paymentMode: 'CASH' },
        { amount: 25000, paymentMode: 'UPI_GPAY_PHONEPE' },
        { amount: 35000, paymentMode: 'BANK_TRANSFER' },
        { amount: 10000, paymentMode: 'UPI_GPAY_PHONEPE' },
      ];

      const modeMap = new Map<string, number>();
      let totalCollected = 0;

      for (const p of payments) {
        totalCollected += p.amount;
        modeMap.set(p.paymentMode, (modeMap.get(p.paymentMode) || 0) + p.amount);
      }

      expect(totalCollected).toBe(85000);
      expect(modeMap.get('CASH')).toBe(15000);
      expect(modeMap.get('UPI_GPAY_PHONEPE')).toBe(35000);
      expect(modeMap.get('BANK_TRANSFER')).toBe(35000);
    });
  });

  describe('Stock Movement Audit Inflow vs Outflow Logic', () => {
    it('aggregates stock in vs sold vs damaged piece adjustments', () => {
      const movements = [
        { transactionType: 'STOCK_IN', quantityChange: 50 },
        { transactionType: 'STOCK_IN', quantityChange: 30 },
        { transactionType: 'SALE', quantityChange: -20 },
        { transactionType: 'SALE', quantityChange: -15 },
        { transactionType: 'DAMAGED_LOST', quantityChange: -2 },
      ];

      let stockIn = 0;
      let sold = 0;
      let damaged = 0;

      for (const m of movements) {
        if (m.transactionType === 'STOCK_IN') {
          stockIn += m.quantityChange;
        } else if (m.transactionType === 'SALE') {
          sold += Math.abs(m.quantityChange);
        } else if (m.transactionType === 'DAMAGED_LOST') {
          damaged += Math.abs(m.quantityChange);
        }
      }

      expect(stockIn).toBe(80);
      expect(sold).toBe(35);
      expect(damaged).toBe(2);
    });
  });
});
