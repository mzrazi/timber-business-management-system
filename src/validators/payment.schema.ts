import { z } from 'zod';

export const RecordPaymentSchema = z.object({
  customerId: z.string().min(1, 'Customer is required'),
  saleId: z.string().optional().or(z.literal('')),
  amount: z.number().positive('Payment amount must be greater than ₹0'),
  paymentDate: z.string().optional(),
  paymentMode: z
    .enum(['CASH', 'UPI_GPAY_PHONEPE', 'BANK_TRANSFER', 'CHEQUE', 'OTHER'])
    .default('CASH'),
  referenceNumber: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export type RecordPaymentInput = z.infer<typeof RecordPaymentSchema>;
