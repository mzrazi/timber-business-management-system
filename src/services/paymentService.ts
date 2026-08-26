import { connectToDatabase } from '@/lib/db/connection';
import Payment, { IPayment } from '@/models/Payment';
import Customer from '@/models/Customer';
import Sale from '@/models/Sale';
import { RecordPaymentInput } from '@/validators/payment.schema';
import mongoose from 'mongoose';

export interface PaymentFilterOptions {
  customerId?: string;
  saleId?: string;
  paymentMode?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

/**
 * Generates sequential payment number
 */
async function getNextPaymentNumber(): Promise<string> {
  const count = await Payment.countDocuments();
  return `PAY-${(count + 1).toString().padStart(4, '0')}`;
}

/**
 * Records a customer payment, updates linked Sale balance and payment status
 */
export async function recordPayment(
  input: RecordPaymentInput,
  userId?: string
): Promise<IPayment> {
  await connectToDatabase();

  const customer = await Customer.findById(input.customerId);
  if (!customer) {
    throw new Error('Customer not found');
  }

  let invoiceNumberSnapshot: string | undefined = undefined;

  // If payment is linked to a specific Sale/Invoice
  if (input.saleId && mongoose.Types.ObjectId.isValid(input.saleId)) {
    const sale = await Sale.findById(input.saleId);
    if (!sale) {
      throw new Error('Linked sale invoice not found');
    }

    invoiceNumberSnapshot = sale.invoiceNumber;

    // Update sale's paid and balance due amounts
    const newPaidAmount = Number((sale.paidAmount + input.amount).toFixed(2));
    const newBalanceDue = Number(Math.max(0, sale.grandTotalAmount - newPaidAmount).toFixed(2));

    sale.paidAmount = newPaidAmount;
    sale.balanceDueAmount = newBalanceDue;
    sale.paymentStatus = newBalanceDue === 0 ? 'PAID' : 'PARTIALLY_PAID';
    await sale.save();
  }

  const paymentNumber = await getNextPaymentNumber();

  const payment = await Payment.create({
    paymentNumber,
    customerId: customer._id,
    saleId: input.saleId && mongoose.Types.ObjectId.isValid(input.saleId) ? new mongoose.Types.ObjectId(input.saleId) : undefined,
    invoiceNumber: invoiceNumberSnapshot,
    amount: input.amount,
    paymentDate: input.paymentDate ? new Date(input.paymentDate) : new Date(),
    paymentMode: input.paymentMode,
    referenceNumber: input.referenceNumber?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    createdBy: userId ? new mongoose.Types.ObjectId(userId) : undefined,
  });

  return payment;
}

/**
 * Retrieve payments with search and filtering
 */
export async function getPayments(options: PaymentFilterOptions = {}) {
  await connectToDatabase();

  const query: any = {};

  if (options.customerId && mongoose.Types.ObjectId.isValid(options.customerId)) {
    query.customerId = options.customerId;
  }

  if (options.saleId && mongoose.Types.ObjectId.isValid(options.saleId)) {
    query.saleId = options.saleId;
  }

  if (options.paymentMode) {
    query.paymentMode = options.paymentMode;
  }

  if (options.startDate || options.endDate) {
    query.paymentDate = {};
    if (options.startDate) {
      query.paymentDate.$gte = new Date(options.startDate);
    }
    if (options.endDate) {
      const end = new Date(options.endDate);
      end.setHours(23, 59, 59, 999);
      query.paymentDate.$lte = end;
    }
  }

  if (options.search) {
    const searchRegex = new RegExp(options.search.trim(), 'i');
    query.$or = [
      { paymentNumber: searchRegex },
      { invoiceNumber: searchRegex },
      { referenceNumber: searchRegex },
      { notes: searchRegex },
    ];
  }

  const payments = await Payment.find(query)
    .sort({ paymentDate: -1, createdAt: -1 })
    .populate('customerId', 'name phone gstin')
    .lean();

  return payments;
}

/**
 * Calculate dynamic outstanding dues aggregated per customer
 */
export async function getOutstandingDues() {
  await connectToDatabase();

  // 1. Fetch all confirmed sales and payments
  const [sales, payments, customers] = await Promise.all([
    Sale.find({ status: 'CONFIRMED' }).lean(),
    Payment.find().lean(),
    Customer.find({ isActive: true }).lean(),
  ]);

  // Aggregate Sales totals by customerId
  const salesMap = new Map<string, { totalBilled: number; unpaidSalesCount: number }>();
  for (const s of sales) {
    const cid = s.customerId.toString();
    const existing = salesMap.get(cid) || { totalBilled: 0, unpaidSalesCount: 0 };
    existing.totalBilled += s.grandTotalAmount;
    if (s.paymentStatus !== 'PAID') {
      existing.unpaidSalesCount += 1;
    }
    salesMap.set(cid, existing);
  }

  // Aggregate Payments totals by customerId
  const paymentsMap = new Map<string, number>();
  for (const p of payments) {
    const cid = p.customerId.toString();
    const existing = paymentsMap.get(cid) || 0;
    paymentsMap.set(cid, existing + p.amount);
  }

  // Build customer dues list
  const duesList = [];
  let totalReceivables = 0;

  for (const c of customers) {
    const cid = c._id.toString();
    const salesInfo = salesMap.get(cid) || { totalBilled: 0, unpaidSalesCount: 0 };
    const totalPaid = paymentsMap.get(cid) || 0;
    const outstandingDue = Number(Math.max(0, salesInfo.totalBilled - totalPaid).toFixed(2));

    if (outstandingDue > 0) {
      totalReceivables += outstandingDue;
      duesList.push({
        customer: c,
        totalBilled: salesInfo.totalBilled,
        totalPaid,
        outstandingDue,
        unpaidSalesCount: salesInfo.unpaidSalesCount,
      });
    }
  }

  // Sort highest due first
  duesList.sort((a, b) => b.outstandingDue - a.outstandingDue);

  return {
    duesList,
    totalReceivables: Number(totalReceivables.toFixed(2)),
    debtorCustomersCount: duesList.length,
  };
}
