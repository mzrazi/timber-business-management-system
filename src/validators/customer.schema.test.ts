import { describe, expect, it } from 'vitest';
import { CreateCustomerSchema, UpdateCustomerSchema } from './customer.schema';

describe('customer PAN validation', () => {
  const customer = { name: 'Test Customer', phone: '0000000005' };

  it('rejects malformed PAN on create and update', () => {
    expect(CreateCustomerSchema.safeParse({ ...customer, pan: 'BAD' }).success).toBe(false);
    expect(UpdateCustomerSchema.safeParse({ pan: 'BAD' }).success).toBe(false);
  });

  it('accepts and normalizes a valid PAN', () => {
    expect(CreateCustomerSchema.parse({ ...customer, pan: ' aaaaa0000a ' }).pan).toBe('AAAAA0000A');
  });

  it('allows an empty or omitted PAN', () => {
    expect(CreateCustomerSchema.safeParse({ ...customer, pan: '' }).success).toBe(true);
    expect(UpdateCustomerSchema.parse({ pan: '' }).pan).toBe('');
    expect(UpdateCustomerSchema.parse({ name: 'New Name' })).not.toHaveProperty('pan');
  });
});
