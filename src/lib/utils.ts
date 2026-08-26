import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merge Tailwind classes cleanly without conflicts
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format numbers into Indian Rupee format (e.g. ₹ 1,25,000.00)
 */
export function formatCurrency(amount: number | undefined | null): string {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return '₹0.00';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Format a Date object or ISO string to standard Indian Date format (DD/MM/YYYY)
 */
export function formatDate(date: Date | string | undefined | null): string {
  if (!date) return '-';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '-';

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

/**
 * Format volume numbers with 3 decimal precision for wood measurement accuracy
 */
export function formatVolume(volume: number | undefined | null, unit: 'CFT' | 'CBM' = 'CFT'): string {
  if (volume === undefined || volume === null || isNaN(volume)) {
    return `0.000 ${unit}`;
  }
  return `${volume.toFixed(3)} ${unit}`;
}
