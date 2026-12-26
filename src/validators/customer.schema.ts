import { z } from 'zod';

export const CustomerAddressSchema = z.object({
  street: z.string().trim().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().default('Kerala'),
  stateCode: z.string().trim().default('32'),
  pincode: z.string().trim().optional(),
});

export const CreateCustomerSchema = z.object({
  name: z.string().min(2, 'Customer name must be at least 2 characters').trim(),
  phone: z.string().min(10, 'Phone number must be at least 10 digits').trim(),
  secondaryPhone: z.string().trim().optional(),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  address: CustomerAddressSchema.optional(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid Indian GSTIN format')
    .optional()
    .or(z.literal('')),
  pan: z.string().trim().toUpperCase()
    .regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'PAN must contain 5 letters, 4 digits and 1 letter')
    .optional().or(z.literal('')),
  notes: z.string().trim().optional(),
});

export const UpdateCustomerSchema = CreateCustomerSchema.partial();

export type CreateCustomerInput = z.infer<typeof CreateCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof UpdateCustomerSchema>;
