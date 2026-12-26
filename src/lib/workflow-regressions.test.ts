import { describe, expect, it } from 'vitest';
import { totalInventoryVolumeCft, convertVolume } from '@/lib/calculations/volumeUnits';
import { paymentRecordHref } from '@/lib/client/paymentLinks';
import { resolveStockCode } from '@/lib/client/stockCode';
import { UpdateBusinessSettingsSchema } from '@/validators/settings.schema';

describe('stock entry and invoice workflow regressions', () => {
  it('retains a manual SKU across dimension changes until reset', () => {
    expect(resolveStockCode('CT-TEAK-2.5x4x10', null)).toBe('CT-TEAK-2.5x4x10');
    expect(resolveStockCode('CT-TEAK-2.6x4.1x10', 'DEMO-TEST-001')).toBe('DEMO-TEST-001');
    expect(resolveStockCode('CT-TEAK-2.6x4.1x10', null)).toBe('CT-TEAK-2.6x4.1x10');
    expect(resolveStockCode('generated', '')).toBe('');
  });

  it('converts mixed inventory units before summing', () => {
    const total = totalInventoryVolumeCft([
      { totalVolume: 44.404, volumeUnit: 'CFT', timberType: 'CUT_TIMBER' },
      { totalVolume: 3.398, volumeUnit: 'CBM', timberType: 'RAW_LOG' },
    ]);
    expect(total).toBeCloseTo(164.4032374466, 6);
    expect(convertVolume(0.3398, 'CBM', 'CFT')).toBeCloseTo(12, 2);
  });

  it('builds payment links with the customer ID from populated or unpopulated sales', () => {
    const sale = '64f1a2b3c4d5e6f7a8b9c001';
    const customer = '64f1a2b3c4d5e6f7a8b9c002';
    const href = paymentRecordHref(sale, { _id: customer });
    expect(href).toBe(paymentRecordHref(sale, customer));
    const params = new URL(href!, 'http://localhost').searchParams;
    expect(params.get('saleId')).toBe(sale);
    expect(params.get('customerId')).toBe(customer);
    expect(paymentRecordHref(sale, null)).toBeNull();
    expect(paymentRecordHref(sale, '[object Object]')).toBeNull();
  });

  it('validates optional PAN when provided', () => {
    const profile = { businessName: 'Test Depot', phone: '0000000000',
      address: { line1: 'Test Yard', city: 'Kochi' } };
    expect(UpdateBusinessSettingsSchema.safeParse({ ...profile, pan: '' }).success).toBe(true);
    expect(UpdateBusinessSettingsSchema.safeParse({ ...profile, pan: 'abcde1234f' }).success).toBe(true);
    expect(UpdateBusinessSettingsSchema.safeParse({ ...profile, pan: 'AB' }).success).toBe(false);
  });
});
