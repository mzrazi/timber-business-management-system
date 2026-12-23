import { connectToDatabase } from '@/lib/db/connection';
import Sale, { ISale } from '@/models/Sale';
import Customer from '@/models/Customer';
import InventoryItem from '@/models/InventoryItem';
import InventoryTransaction from '@/models/InventoryTransaction';
import BusinessSettings from '@/models/BusinessSettings';
import Payment from '@/models/Payment';
import { calculateLineGst, calculateInvoiceTotals } from '@/lib/calculations/gst';
import { CreateSaleInput } from '@/validators/sale.schema';
import mongoose from 'mongoose';
import { getNextSequenceValue } from '@/models/Counter';

export interface SalesFilterOptions {
  customerId?: string;
  paymentStatus?: 'PAID' | 'PARTIALLY_PAID' | 'UNPAID';
  startDate?: string;
  endDate?: string;
  search?: string;
}

/**
 * Ensures business settings exist and returns the next formatted invoice number
 */
async function getNextInvoiceNumber(session: mongoose.ClientSession): Promise<string> {
  let settings = await BusinessSettings.findOne().session(session);
  if (!settings) {
    [settings] = await BusinessSettings.create([{
      businessName: 'Timber Traders',
      invoicePrefix: 'INV-',
      nextInvoiceNumber: 1,
      defaultGstRate: 18,
    }], { session });
  }

  const prefix = settings.invoicePrefix || 'INV-';
  const legacy = await Sale.find({ invoiceNumber: new RegExp(`^${prefix}\\d+$`) }).select('invoiceNumber').session(session).lean();
  const highestExisting = legacy.reduce((max, sale) => Math.max(max, Number(sale.invoiceNumber.slice(prefix.length)) || 0), 0);
  const { rawNumber, formatted } = await getNextSequenceValue('invoice_number', {
    prefix,
    initialValue: Math.max(settings.nextInvoiceNumber || 1, highestExisting + 1),
    session,
  });
  settings.nextInvoiceNumber = rawNumber + 1;
  await settings.save({ session });
  return formatted;
}

/**
 * Ensures sequential payment number generation
 */
async function getNextPaymentNumber(session: mongoose.ClientSession): Promise<string> {
  const payments = await Payment.find({ paymentNumber: /^PAY-\d+$/ }).select('paymentNumber').session(session).lean();
  const highest = payments.reduce((max, payment) => Math.max(max, Number(payment.paymentNumber.slice(4)) || 0), 0);
  return (await getNextSequenceValue('payment_number', { prefix: 'PAY-', initialValue: highest + 1, session })).formatted;
}

/**
 * Creates a Sale, validates stock, snapshots historical data, updates inventory, 
 * creates inventory audit transactions, and records initial payment if provided.
 */
export async function createSale(input: CreateSaleInput, userId?: string): Promise<ISale> {
  await connectToDatabase();
  const session = await mongoose.startSession();
  let createdSale: ISale | null = null;
  try {
    await session.withTransaction(async () => {

  // 1. Verify Customer
  const customer = await Customer.findById(input.customerId).session(session);
  if (!customer) {
    throw new Error('Customer not found');
  }

  // 2. Validate Stock Availability & Prepare Line Items
  const preparedItems: Array<{ invItem: mongoose.Types.ObjectId; saleItemData: Record<string, any> }> = [];

  for (const itemInput of input.items) {
    const invItem = await InventoryItem.findById(itemInput.itemId).session(session);
    if (!invItem || !invItem.isActive) {
      throw new Error(`Inventory item "${itemInput.itemId}" not found or inactive`);
    }

    if (invItem.quantity < itemInput.quantity) {
      throw new Error(
        `Insufficient stock for "${invItem.woodType} (${invItem.itemCode})". Available: ${invItem.quantity} pcs, Requested: ${itemInput.quantity} pcs.`
      );
    }

    // Prepare human-readable description
    let description = `${invItem.woodType}`;
    if (invItem.timberType === 'CUT_TIMBER' && invItem.cutDimensions) {
      description += ` ${invItem.cutDimensions.thickness}″ × ${invItem.cutDimensions.width}″ × ${invItem.cutDimensions.length}′`;
    } else if (invItem.timberType === 'RAW_LOG' && invItem.logDimensions) {
      const type = invItem.logDimensions.dimensionType === 'GIRTH' ? 'Girth' : 'Dia';
      description += ` Log (${type}: ${invItem.logDimensions.dimensionValue}″ × ${invItem.logDimensions.length}′)`;
    }

    const totalVolume = Number((invItem.unitVolume * itemInput.quantity).toFixed(3));

    // Calculate line taxable amount based on rate unit
    let taxableAmount = 0;
    if (invItem.rateUnit === 'PER_CFT') {
      taxableAmount = Number((totalVolume * itemInput.unitRate).toFixed(2));
    } else if (invItem.rateUnit === 'PER_PIECE') {
      taxableAmount = Number((itemInput.quantity * itemInput.unitRate).toFixed(2));
    } else if (invItem.rateUnit === 'PER_CBM') {
      taxableAmount = Number((totalVolume * itemInput.unitRate).toFixed(2));
    }

    // Calculate line GST breakdown
    const lineGst = calculateLineGst({
      taxableAmount,
      gstRatePercent: itemInput.gstRatePercent ?? 18,
      taxType: input.taxType,
    });

    preparedItems.push({
      invItem: invItem._id,
      saleItemData: {
        itemId: invItem._id,
        timberType: invItem.timberType,
        woodType: invItem.woodType,
        itemDescription: description,
        dimensionsSnapshot:
          invItem.timberType === 'CUT_TIMBER' ? invItem.cutDimensions : invItem.logDimensions,
        unitVolume: invItem.unitVolume,
        quantity: itemInput.quantity,
        totalVolume,
        rateUnit: invItem.rateUnit,
        unitRate: itemInput.unitRate,
        taxableAmount,
        gstRatePercent: lineGst.gstRatePercent,
        cgstAmount: lineGst.cgstAmount,
        sgstAmount: lineGst.sgstAmount,
        igstAmount: lineGst.igstAmount,
        totalAmount: lineGst.lineTotalAmount,
      },
    });
  }

  // 3. Compute Invoice Totals
  const totals = calculateInvoiceTotals({
    items: preparedItems.map((p) => ({
      taxableAmount: p.saleItemData.taxableAmount,
      gstRatePercent: p.saleItemData.gstRatePercent,
    })),
    taxType: input.taxType,
    paidAmount: input.initialPaymentAmount || 0,
  });
  if (totals.paidAmount > totals.grandTotalAmount) {
    throw new Error('Initial payment exceeds the invoice total');
  }

  // 4. Generate sequential Invoice Number
  const invoiceNumber = await getNextInvoiceNumber(session);
  const settings = await BusinessSettings.findOne().session(session);

  // 5. Deduct Inventory & Create Immutable Audit Transactions
  for (const prep of preparedItems) {
    const { saleItemData } = prep;
    const invItem = await InventoryItem.findOneAndUpdate(
      { _id: prep.invItem, isActive: true, quantity: { $gte: saleItemData.quantity } },
      { $inc: { quantity: -saleItemData.quantity, totalVolume: -saleItemData.totalVolume } },
      { new: false, session }
    );
    if (!invItem) throw new Error(`Insufficient stock for inventory item ${prep.invItem}`);
    const quantityBefore = invItem.quantity;
    const quantityAfter = quantityBefore - saleItemData.quantity;
    const volumeBefore = invItem.totalVolume;
    const volumeAfter = Number((quantityAfter * invItem.unitVolume).toFixed(3));

    // Update inventory item
    const updatedVolume = Number((quantityAfter * invItem.unitVolume).toFixed(3));
    await InventoryItem.updateOne({ _id: prep.invItem }, { $set: { totalVolume: updatedVolume } }, { session });

    // Create immutable audit transaction
    await InventoryTransaction.create([{
      itemId: prep.invItem,
      transactionType: 'SALE',
      quantityChange: -saleItemData.quantity,
      volumeChange: -saleItemData.totalVolume,
      quantityBefore,
      quantityAfter,
      volumeBefore,
      volumeAfter,
      referenceType: 'SALE',
      unitRate: saleItemData.unitRate,
      reason: `Sold on invoice ${invoiceNumber}`,
      createdBy: userId ? new mongoose.Types.ObjectId(userId) : undefined,
    }], { session });
  }

  // 6. Create the Sale Record with historical customer snapshot
  const [sale] = await Sale.create([{
    invoiceNumber,
    customerId: customer._id,
    businessSnapshot: settings ? {
      businessName: settings.businessName,
      tagline: settings.tagline,
      address: settings.address,
      phone: settings.phone,
      gstin: settings.gstin,
      pan: settings.pan,
      bankDetails: settings.bankDetails,
      termsAndConditions: settings.termsAndConditions,
    } : undefined,
    customerSnapshot: {
      name: customer.name,
      phone: customer.phone,
      address: customer.address,
      gstin: customer.gstin,
    },
    saleDate: input.saleDate ? new Date(input.saleDate) : new Date(),
    items: preparedItems.map((p) => p.saleItemData),
    subtotalTaxableAmount: totals.subtotalTaxableAmount,
    taxType: totals.taxType,
    totalCgstAmount: totals.totalCgstAmount,
    totalSgstAmount: totals.totalSgstAmount,
    totalIgstAmount: totals.totalIgstAmount,
    totalTaxAmount: totals.totalTaxAmount,
    roundOffAmount: totals.roundOffAmount,
    grandTotalAmount: totals.grandTotalAmount,
    paidAmount: totals.paidAmount,
    balanceDueAmount: totals.balanceDueAmount,
    paymentStatus: totals.paymentStatus,
    notes: input.notes,
    status: 'CONFIRMED',
    createdBy: userId ? new mongoose.Types.ObjectId(userId) : undefined,
  }], { session });

  // 7. If initial payment was made at sale checkout, create Payment record
  if (totals.paidAmount > 0) {
    const paymentNumber = await getNextPaymentNumber(session);
    await Payment.create([{
      paymentNumber,
      customerId: customer._id,
      saleId: sale._id,
      invoiceNumber: sale.invoiceNumber,
      amount: totals.paidAmount,
      paymentDate: sale.saleDate,
      paymentMode: input.paymentMode || 'CASH',
      referenceNumber: input.paymentReference,
      notes: `Initial checkout payment for invoice ${sale.invoiceNumber}`,
      createdBy: userId ? new mongoose.Types.ObjectId(userId) : undefined,
    }], { session });
  }

      createdSale = sale;
    });
    if (!createdSale) throw new Error('Sale transaction did not produce a result');
    return createdSale;
  } finally {
    await session.endSession();
  }
}

/**
 * Retrieve sales with search, date range, and payment status filters
 */
export async function getSales(options: SalesFilterOptions = {}) {
  await connectToDatabase();

  const query: any = { status: 'CONFIRMED' };

  if (options.customerId && mongoose.Types.ObjectId.isValid(options.customerId)) {
    query.customerId = options.customerId;
  }

  if (options.paymentStatus) {
    query.paymentStatus = options.paymentStatus;
  }

  if (options.startDate || options.endDate) {
    query.saleDate = {};
    if (options.startDate) {
      query.saleDate.$gte = new Date(options.startDate);
    }
    if (options.endDate) {
      const end = new Date(options.endDate);
      end.setHours(23, 59, 59, 999);
      query.saleDate.$lte = end;
    }
  }

  if (options.search) {
    const searchRegex = new RegExp(options.search.trim(), 'i');
    query.$or = [
      { invoiceNumber: searchRegex },
      { 'customerSnapshot.name': searchRegex },
      { 'customerSnapshot.phone': searchRegex },
    ];
  }

  const sales = await Sale.find(query).sort({ saleDate: -1, createdAt: -1 }).lean();
  return sales;
}

/**
 * Retrieve a single sale by ID with linked payment records
 */
export async function getSaleById(saleId: string) {
  await connectToDatabase();

  if (!mongoose.Types.ObjectId.isValid(saleId)) {
    return null;
  }

  const sale = await Sale.findById(saleId).populate('customerId').lean();
  if (!sale) return null;

  const payments = await Payment.find({ saleId: sale._id }).sort({ paymentDate: -1 }).lean();

  return { sale, payments };
}

