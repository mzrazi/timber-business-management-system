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
async function getNextInvoiceNumber(): Promise<string> {
  let settings = await BusinessSettings.findOne();
  if (!settings) {
    settings = await BusinessSettings.create({
      businessName: 'Timber Traders',
      invoicePrefix: 'INV-',
      nextInvoiceNumber: 1,
      defaultGstRate: 18,
    });
  }

  const prefix = settings.invoicePrefix || 'INV-';
  const seq = settings.nextInvoiceNumber || 1;
  const formattedNumber = `${prefix}${seq.toString().padStart(4, '0')}`;

  // Increment counter atomically
  settings.nextInvoiceNumber = seq + 1;
  await settings.save();

  return formattedNumber;
}

/**
 * Ensures sequential payment number generation
 */
async function getNextPaymentNumber(): Promise<string> {
  const count = await Payment.countDocuments();
  return `PAY-${(count + 1).toString().padStart(4, '0')}`;
}

/**
 * Creates a Sale, validates stock, snapshots historical data, updates inventory, 
 * creates inventory audit transactions, and records initial payment if provided.
 */
export async function createSale(input: CreateSaleInput, userId?: string): Promise<ISale> {
  await connectToDatabase();

  // 1. Verify Customer
  const customer = await Customer.findById(input.customerId);
  if (!customer) {
    throw new Error('Customer not found');
  }

  // 2. Validate Stock Availability & Prepare Line Items
  const preparedItems: any[] = [];

  for (const itemInput of input.items) {
    const invItem = await InventoryItem.findById(itemInput.itemId);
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
      invItem,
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

  // 4. Generate sequential Invoice Number
  const invoiceNumber = await getNextInvoiceNumber();

  // 5. Deduct Inventory & Create Immutable Audit Transactions
  for (const prep of preparedItems) {
    const { invItem, saleItemData } = prep;
    const quantityBefore = invItem.quantity;
    const quantityAfter = quantityBefore - saleItemData.quantity;
    const volumeBefore = invItem.totalVolume;
    const volumeAfter = Number((quantityAfter * invItem.unitVolume).toFixed(3));

    // Update inventory item
    invItem.quantity = quantityAfter;
    invItem.totalVolume = volumeAfter;
    await invItem.save();

    // Create immutable audit transaction
    await InventoryTransaction.create({
      itemId: invItem._id,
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
    });
  }

  // 6. Create the Sale Record with historical customer snapshot
  const sale = await Sale.create({
    invoiceNumber,
    customerId: customer._id,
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
  });

  // 7. If initial payment was made at sale checkout, create Payment record
  if (totals.paidAmount > 0) {
    const paymentNumber = await getNextPaymentNumber();
    await Payment.create({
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
    });
  }

  return sale;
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
