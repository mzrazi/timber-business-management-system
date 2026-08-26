import { RateUnit } from '@/types';

export interface CutTimberInput {
  thickness: number; // in inches (e.g. 2.5)
  width: number;     // in inches (e.g. 4.0)
  length: number;    // in feet (e.g. 10.0)
  quantity?: number; // count of pieces, defaults to 1
}

export interface CutTimberResult {
  unitVolumeCft: number;   // Volume of a single piece in CFT (Cubic Feet)
  totalVolumeCft: number;  // Volume of all pieces in CFT
  quantity: number;        // Total piece count
}

export interface CutTimberPriceInput extends CutTimberInput {
  unitRate: number;        // Rate in ₹
  rateUnit: RateUnit;      // 'PER_CFT' | 'PER_PIECE'
}

export interface CutTimberPriceResult extends CutTimberResult {
  unitRate: number;
  rateUnit: RateUnit;
  taxableAmount: number;   // Calculated taxable line amount in ₹
}

/**
 * Standard Indian/Kerala Timber Trade formula for Cut (Sawn) Timber:
 * 
 * Formula: Volume (CFT) = (Thickness in inches * Width in inches * Length in feet) / 144
 * 
 * Note: 144 is the standard conversion factor when Thickness and Width are in inches 
 * and Length is in feet (12 * 12 = 144).
 * 
 * TO_BE_CONFIRMED: If owner confirms a variation (e.g. length in inches divided by 1728),
 * replace only this function implementation.
 */
export function calculateCutTimberVolume(input: CutTimberInput): CutTimberResult {
  const { thickness, width, length, quantity = 1 } = input;

  if (thickness <= 0 || width <= 0 || length <= 0 || quantity <= 0) {
    return {
      unitVolumeCft: 0,
      totalVolumeCft: 0,
      quantity: Math.max(0, quantity),
    };
  }

  // Calculate volume per single piece
  const unitVolumeCft = (thickness * width * length) / 144;
  
  // Total volume rounded to 3 decimal places (standard timber precision)
  const totalVolumeCft = unitVolumeCft * quantity;

  return {
    unitVolumeCft: Number(unitVolumeCft.toFixed(4)),
    totalVolumeCft: Number(totalVolumeCft.toFixed(3)),
    quantity,
  };
}

/**
 * Calculate taxable line amount for Cut Timber based on rate and rate unit
 */
export function calculateCutTimberPrice(input: CutTimberPriceInput): CutTimberPriceResult {
  const volumeResult = calculateCutTimberVolume(input);
  const { unitRate, rateUnit } = input;

  let taxableAmount = 0;

  if (unitRate > 0) {
    if (rateUnit === 'PER_CFT') {
      taxableAmount = volumeResult.totalVolumeCft * unitRate;
    } else if (rateUnit === 'PER_PIECE') {
      taxableAmount = volumeResult.quantity * unitRate;
    }
  }

  return {
    ...volumeResult,
    unitRate,
    rateUnit,
    taxableAmount: Number(taxableAmount.toFixed(2)),
  };
}
