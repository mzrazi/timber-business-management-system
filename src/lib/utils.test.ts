import { describe, it, expect } from 'vitest';
import { cn, formatCurrency, formatDate, formatVolume } from './utils';

describe('Utils', () => {
  it('merges class names cleanly', () => {
    expect(cn('px-2 py-1', 'bg-blue-500', { 'text-white': true, 'opacity-50': false })).toBe(
      'px-2 py-1 bg-blue-500 text-white'
    );
  });

  it('formats Indian Rupee currency correctly', () => {
    const formatted = formatCurrency(50000);
    expect(formatted).toContain('50,000');
    expect(formatCurrency(0)).toContain('0.00');
    expect(formatCurrency(null)).toContain('0.00');
  });

  it('formats dates into DD/MM/YYYY format', () => {
    const date = new Date(2026, 7, 17); // Aug 17, 2026
    const formatted = formatDate(date);
    expect(formatted).toBe('17/08/2026');
  });

  it('formats volume with 3 decimals precision', () => {
    expect(formatVolume(2.4567, 'CFT')).toBe('2.457 CFT');
    expect(formatVolume(0, 'CBM')).toBe('0.000 CBM');
    expect(formatVolume(null)).toBe('0.000 CFT');
  });
});
