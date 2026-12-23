import { connectToDatabase } from '@/lib/db/connection';
import BusinessSettings, { IBusinessSettings } from '@/models/BusinessSettings';
import { UpdateBusinessSettingsInput } from '@/validators/settings.schema';

/**
 * Retrieves the singleton business profile & GST settings
 */
export async function getBusinessSettings(): Promise<IBusinessSettings> {
  await connectToDatabase();

  let settings = await BusinessSettings.findOne();
  if (!settings) {
    settings = await BusinessSettings.create({
      businessName: 'Timber Traders',
      tagline: 'Wholesale & Retail Timber Depot',
      address: {
        line1: 'Main Timber Market Road',
        city: 'Perumbavoor',
        state: 'Kerala',
        stateCode: '32',
        pincode: '683542',
      },
      phone: '9847000000',
      gstin: '32AAAAA0000A1Z5',
      invoicePrefix: 'INV-',
      nextInvoiceNumber: 1,
      defaultGstRate: 18,
      bankDetails: {
        bankName: 'State Bank of India',
        accountName: 'Timber Traders',
        accountNumber: '12345678901',
        ifscCode: 'SBIN0001234',
        branchName: 'Perumbavoor Branch',
        upiId: 'timbertraders@upi',
      },
      termsAndConditions: [
        'Goods once sold will not be taken back without prior inspection.',
        'Volume measurements are based on standard timber depot formulas.',
        'Payment terms as agreed upon invoice generation.',
      ],
    });
  }

  return settings;
}

/**
 * Updates the business profile & GST settings
 */
export async function updateBusinessSettings(
  input: UpdateBusinessSettingsInput
): Promise<IBusinessSettings> {
  await connectToDatabase();

  let settings = await BusinessSettings.findOne();
  if (!settings) {
    settings = new BusinessSettings();
  }

  settings.businessName = input.businessName.trim();
  settings.tradeName = input.tradeName?.trim() || undefined;
  settings.tagline = input.tagline?.trim() || undefined;
  settings.address = {
    line1: input.address.line1.trim(),
    line2: input.address.line2?.trim() || undefined,
    city: input.address.city.trim(),
    state: input.address.state?.trim() || 'Kerala',
    stateCode: input.address.stateCode?.trim() || '32',
    pincode: input.address.pincode?.trim() || '683542',
  };
  settings.phone = input.phone.trim();
  settings.alternatePhone = input.alternatePhone?.trim() || undefined;
  settings.email = input.email?.trim() || undefined;
  settings.gstin = input.gstin?.trim().toUpperCase() || undefined;
  settings.pan = input.pan?.trim().toUpperCase() || undefined;
  settings.invoicePrefix = input.invoicePrefix.trim() || 'INV-';
  settings.defaultGstRate = input.defaultGstRate;

  if (input.bankDetails) {
    settings.bankDetails = {
      bankName: input.bankDetails.bankName?.trim() || undefined,
      accountName: input.bankDetails.accountName?.trim() || undefined,
      accountNumber: input.bankDetails.accountNumber?.trim() || undefined,
      ifscCode: input.bankDetails.ifscCode?.trim() || undefined,
      branchName: input.bankDetails.branchName?.trim() || undefined,
      upiId: input.bankDetails.upiId?.trim() || undefined,
    };
  }

  if (input.termsAndConditions) {
    settings.termsAndConditions = input.termsAndConditions;
  }

  await settings.save();
  return settings;
}
