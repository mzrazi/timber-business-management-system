import { z } from 'zod';

export const CutDimensionsSchema = z.object({
  thickness: z.number().positive('Thickness must be greater than 0'),
  width: z.number().positive('Width must be greater than 0'),
  length: z.number().positive('Length must be greater than 0'),
});

export const LogDimensionsSchema = z.object({
  dimensionValue: z.number().positive('Measurement value must be greater than 0'),
  dimensionType: z.enum(['GIRTH', 'DIAMETER']),
  dimensionUnit: z.enum(['INCHES', 'CM']),
  length: z.number().positive('Length must be greater than 0'),
  lengthUnit: z.enum(['FEET', 'METERS']),
});

export const CreateInventoryItemSchema = z
  .object({
    itemCode: z.string().min(2, 'Item code must be at least 2 characters').trim(),
    timberType: z.enum(['CUT_TIMBER', 'RAW_LOG']),
    woodType: z.string().min(2, 'Wood type is required').trim(),
    cutDimensions: CutDimensionsSchema.optional(),
    logDimensions: LogDimensionsSchema.optional(),
    initialQuantity: z.number().int().min(0, 'Initial quantity cannot be negative').default(0),
    purchaseCost: z.number().min(0).optional(),
    defaultSellingRate: z.number().positive('Selling rate must be greater than 0'),
    rateUnit: z.enum(['PER_CFT', 'PER_PIECE', 'PER_CBM']).default('PER_CFT'),
    hsnCode: z.string().optional(),
    location: z.string().optional(),
    lowStockThreshold: z.number().int().min(0).default(5),
  })
  .refine(
    (data) => {
      if (data.timberType === 'CUT_TIMBER') {
        return !!data.cutDimensions;
      }
      if (data.timberType === 'RAW_LOG') {
        return !!data.logDimensions;
      }
      return false;
    },
    {
      message: 'Appropriate dimensions are required for the selected timber type',
      path: ['cutDimensions'],
    }
  );

export const StockAdjustmentSchema = z.object({
  itemId: z.string().min(1, 'Item ID is required'),
  transactionType: z.enum([
    'STOCK_IN',
    'ADJUSTMENT_ADD',
    'ADJUSTMENT_SUB',
    'DAMAGED_LOST',
    'SALE_RETURN',
  ]),
  quantity: z.number().int().positive('Adjustment quantity must be greater than 0'),
  reason: z.string().min(3, 'A clear reason or note is required for stock adjustments').trim(),
  unitRate: z.number().min(0).optional(),
});

export type CreateInventoryItemInput = z.infer<typeof CreateInventoryItemSchema>;
export type StockAdjustmentInput = z.infer<typeof StockAdjustmentSchema>;
