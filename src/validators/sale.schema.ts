import { z } from 'zod';

export const CreateSaleItemInputSchema = z.object({
  itemId: z.string().min(1, 'Item ID is required'),
  quantity: z.number().int().positive('Quantity must be greater than 0'),
  unitRate: z.number().positive('Selling rate must be greater than 0'),
  gstRatePercent: z.number().min(0).default(18),
});

export const CreateSaleSchema = z.object({
  customerId: z.string().min(1, 'Customer ID is required'),
  taxType: z.enum(['INTRA_STATE', 'INTER_STATE']).default('INTRA_STATE'),
  items: z
    .array(CreateSaleItemInputSchema)
    .min(1, 'At least one timber item is required to make a sale'),
  initialPaymentAmount: z.number().min(0).default(0),
  paymentMode: z
    .enum(['CASH', 'UPI_GPAY_PHONEPE', 'BANK_TRANSFER', 'CHEQUE', 'OTHER'])
    .default('CASH'),
  paymentReference: z.string().trim().optional(),
  notes: z.string().trim().optional(),
  saleDate: z.string().optional(),
});

export type CreateSaleInput = z.infer<typeof CreateSaleSchema>;
export type CreateSaleItemInput = z.infer<typeof CreateSaleItemInputSchema>;
