import { RateUnit } from '@/types';

export type LogCalculationFormula = 'HOPPUS_QUARTER_GIRTH' | 'METRIC_CYLINDER';

export interface RawLogInput {
  // Girth or Diameter
  dimensionValue: number;         // Measurement value
  dimensionType: 'GIRTH' | 'DIAMETER'; // Girth (ചുറ്റളവ്) or Diameter (വ്യാസം)
  dimensionUnit: 'INCHES' | 'CM';      // Unit of girth/diameter
  
  // Length
  length: number;                 // Length value
  lengthUnit: 'FEET' | 'METERS';  // Unit of length
  
  quantity?: number;              // Piece count, defaults to 1
  formula?: LogCalculationFormula;// Defaults to HOPPUS_QUARTER_GIRTH
}

export interface RawLogResult {
  unitVolumeCft: number;          // Volume in CFT
  totalVolumeCft: number;         // Total volume in CFT
  unitVolumeCbm: number;          // Volume in m³ (Cubic Meters)
  totalVolumeCbm: number;         // Total volume in m³
  quantity: number;               // Number of logs
  formulaUsed: LogCalculationFormula;
}

export interface RawLogPriceInput extends RawLogInput {
  unitRate: number;               // Rate in ₹
  rateUnit: RateUnit;             // 'PER_CFT' | 'PER_PIECE' | 'PER_CBM'
}

export interface RawLogPriceResult extends RawLogResult {
  unitRate: number;
  rateUnit: RateUnit;
  taxableAmount: number;          // Calculated taxable line amount in ₹
}

// 1 m³ = 35.3147 CFT
const CFT_PER_CBM = 35.3146667;

/**
 * Calculate volume of raw logs.
 * 
 * Supported Formulas:
 * 
 * 1. HOPPUS QUARTER GIRTH (Traditional Indian timber depot standard):
 *    CFT = ((Girth in inches / 4)^2 * Length in feet) / 144
 *        = (Girth^2 * Length) / 2304
 * 
 * 2. METRIC CYLINDER (True geometric volume):
 *    CBM = π * (Diameter in meters / 2)^2 * Length in meters
 * 
 * TO_BE_CONFIRMED: The owner currently uses the "Calculator for Wood" iOS app.
 * Once verified against sample entries from the owner's app, we will confirm
 * whether any custom allowance or specific rounding method is preferred.
 */
export function calculateRawLogVolume(input: RawLogInput): RawLogResult {
  const {
    dimensionValue,
    dimensionType,
    dimensionUnit,
    length,
    lengthUnit,
    quantity = 1,
    formula = 'HOPPUS_QUARTER_GIRTH',
  } = input;

  if (dimensionValue <= 0 || length <= 0 || quantity <= 0) {
    return {
      unitVolumeCft: 0,
      totalVolumeCft: 0,
      unitVolumeCbm: 0,
      totalVolumeCbm: 0,
      quantity: Math.max(0, quantity),
      formulaUsed: formula,
    };
  }

  // Convert dimensions to standard units:
  // Girth in inches, Diameter in inches, Length in feet
  let girthInches = 0;
  let diameterInches = 0;

  if (dimensionType === 'GIRTH') {
    girthInches = dimensionUnit === 'INCHES' ? dimensionValue : dimensionValue / 2.54;
    diameterInches = girthInches / Math.PI;
  } else {
    diameterInches = dimensionUnit === 'INCHES' ? dimensionValue : dimensionValue / 2.54;
    girthInches = diameterInches * Math.PI;
  }

  const lengthFeet = lengthUnit === 'FEET' ? length : length * 3.28084;
  const lengthMeters = lengthUnit === 'METERS' ? length : length * 0.3048;

  let unitVolumeCft = 0;
  let unitVolumeCbm = 0;

  if (formula === 'HOPPUS_QUARTER_GIRTH') {
    // Hoppus formula: (G / 4)^2 * L / 144
    const quarterGirth = girthInches / 4;
    unitVolumeCft = (quarterGirth * quarterGirth * lengthFeet) / 144;
    unitVolumeCbm = unitVolumeCft / CFT_PER_CBM;
  } else {
    // True Cylindrical formula in CBM
    const radiusMeters = (diameterInches * 0.0254) / 2;
    unitVolumeCbm = Math.PI * radiusMeters * radiusMeters * lengthMeters;
    unitVolumeCft = unitVolumeCbm * CFT_PER_CBM;
  }

  const totalVolumeCft = unitVolumeCft * quantity;
  const totalVolumeCbm = unitVolumeCbm * quantity;

  return {
    unitVolumeCft: Number(unitVolumeCft.toFixed(4)),
    totalVolumeCft: Number(totalVolumeCft.toFixed(3)),
    unitVolumeCbm: Number(unitVolumeCbm.toFixed(4)),
    totalVolumeCbm: Number(totalVolumeCbm.toFixed(3)),
    quantity,
    formulaUsed: formula,
  };
}

/**
 * Calculate taxable line amount for Raw Logs based on rate and rate unit
 */
export function calculateRawLogPrice(input: RawLogPriceInput): RawLogPriceResult {
  const volumeResult = calculateRawLogVolume(input);
  const { unitRate, rateUnit } = input;

  let taxableAmount = 0;

  if (unitRate > 0) {
    if (rateUnit === 'PER_CFT') {
      taxableAmount = volumeResult.totalVolumeCft * unitRate;
    } else if (rateUnit === 'PER_CBM') {
      taxableAmount = volumeResult.totalVolumeCbm * unitRate;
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
