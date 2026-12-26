import { z } from 'zod';

export const UpdateBusinessSettingsSchema = z.object({
  businessName: z.string().min(2, 'Business name is required').trim(),
  tradeName: z.string().trim().optional(),
  tagline: z.string().trim().optional(),
  address: z.object({
    line1: z.string().min(2, 'Address line 1 is required').trim(),
    line2: z.string().trim().optional(),
    city: z.string().min(2, 'City is required').trim(),
    state: z.string().trim().default('Kerala'),
    stateCode: z.string().trim().default('32'),
    pincode: z.string().trim().default('683542'),
  }),
  phone: z.string().min(10, 'Valid phone number is required').trim(),
  alternatePhone: z.string().trim().optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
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
  invoicePrefix: z.string().trim().default('INV-'),
  defaultGstRate: z.number().min(0).max(100).default(18),
  bankDetails: z
    .object({
      bankName: z.string().trim().optional(),
      accountName: z.string().trim().optional(),
      accountNumber: z.string().trim().optional(),
      ifscCode: z.string().trim().optional(),
      branchName: z.string().trim().optional(),
      upiId: z.string().trim().optional(),
    })
    .optional(),
  termsAndConditions: z.array(z.string()).optional(),
});

export type UpdateBusinessSettingsInput = z.infer<typeof UpdateBusinessSettingsSchema>;
