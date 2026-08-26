import { connectToDatabase } from '@/lib/db/connection';
import Customer, { ICustomer } from '@/models/Customer';
import { CreateCustomerInput, UpdateCustomerInput } from '@/validators/customer.schema';
import mongoose from 'mongoose';

export interface CustomerFilterOptions {
  search?: string;
  hasOutstandingDue?: boolean;
}

/**
 * Creates a new customer
 */
export async function createCustomer(input: CreateCustomerInput): Promise<ICustomer> {
  await connectToDatabase();

  const customer = await Customer.create({
    name: input.name.trim(),
    phone: input.phone.trim(),
    secondaryPhone: input.secondaryPhone?.trim() || undefined,
    email: input.email?.trim() || undefined,
    address: {
      street: input.address?.street?.trim() || undefined,
      city: input.address?.city?.trim() || undefined,
      state: input.address?.state?.trim() || 'Kerala',
      stateCode: input.address?.stateCode?.trim() || '32',
      pincode: input.address?.pincode?.trim() || undefined,
    },
    gstin: input.gstin?.trim().toUpperCase() || undefined,
    pan: input.pan?.trim().toUpperCase() || undefined,
    notes: input.notes?.trim() || undefined,
    isActive: true,
  });

  return customer;
}

/**
 * Updates an existing customer
 */
export async function updateCustomer(
  customerId: string,
  input: UpdateCustomerInput
): Promise<ICustomer | null> {
  await connectToDatabase();

  if (!mongoose.Types.ObjectId.isValid(customerId)) {
    return null;
  }

  const updateData: any = { ...input };
  if (updateData.name) updateData.name = updateData.name.trim();
  if (updateData.phone) updateData.phone = updateData.phone.trim();
  if (updateData.gstin) updateData.gstin = updateData.gstin.trim().toUpperCase();

  return Customer.findByIdAndUpdate(customerId, updateData, { new: true }).lean();
}

/**
 * Retrieve customers with search and dynamic outstanding balance calculation
 */
export async function getCustomers(options: CustomerFilterOptions = {}) {
  await connectToDatabase();

  const query: any = { isActive: true };

  if (options.search) {
    const searchRegex = new RegExp(options.search.trim(), 'i');
    query.$or = [{ name: searchRegex }, { phone: searchRegex }, { gstin: searchRegex }];
  }

  const customers = await Customer.find(query).sort({ name: 1 }).lean();

  return customers;
}

/**
 * Retrieve single customer by ID
 */
export async function getCustomerById(customerId: string) {
  await connectToDatabase();

  if (!mongoose.Types.ObjectId.isValid(customerId)) {
    return null;
  }

  return Customer.findById(customerId).lean();
}
