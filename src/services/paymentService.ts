import { connectToDatabase } from '@/lib/db/connection';
import Payment, { IPayment } from '@/models/Payment';
import Customer from '@/models/Customer';
import Sale from '@/models/Sale';
import { RecordPaymentInput } from '@/validators/payment.schema';
import mongoose from 'mongoose';
import { getNextSequenceValue } from '@/models/Counter';
import { BusinessError } from '@/lib/apiErrors';
import { idempotentTransaction } from '@/lib/idempotency';
import type { PaymentMode } from '@/types';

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
async function getNextPaymentNumber(session: mongoose.ClientSession): Promise<string> {
  const payments = await Payment.find({ paymentNumber: /^PAY-\d+$/ }).select('paymentNumber').session(session).lean();
  const highest = payments.reduce((max, payment) => Math.max(max, Number(payment.paymentNumber.slice(4)) || 0), 0);
  return (await getNextSequenceValue('payment_number', { prefix: 'PAY-', initialValue: highest + 1, session })).formatted;
}

/**
 * Records a customer payment, updates linked Sale balance and payment status
 */
export async function recordPayment(
  input: RecordPaymentInput,
  userId?: string,
  requestKey?: string | null
): Promise<IPayment> {
  await connectToDatabase();
  return idempotentTransaction({
    operation: 'payment', userId, key: requestKey, payload: input,
    load: async (id, session) => Payment.findById(id).session(session ?? null),
    work: async (session) => {
  const customer = await Customer.findById(input.customerId).session(session);
  if (!customer) {
    throw new BusinessError('Customer not found');
  }
  if (!input.saleId) throw new BusinessError('Payment must be allocated to an invoice');

  let invoiceNumberSnapshot: string | undefined = undefined;

  // If payment is linked to a specific Sale/Invoice
  if (input.saleId) {
    if (!mongoose.Types.ObjectId.isValid(input.saleId)) throw new BusinessError('Invalid linked sale ID');
    const sale = await Sale.findById(input.saleId).session(session);
    if (!sale) {
      throw new BusinessError('Linked sale invoice not found');
    }
    if (sale.customerId.toString() !== customer._id.toString()) {
      throw new BusinessError('Payment customer must match the linked sale customer');
    }
    if (input.amount > sale.balanceDueAmount) {
      throw new BusinessError('Payment amount exceeds the outstanding invoice balance');
    }

    invoiceNumberSnapshot = sale.invoiceNumber;

    const update = await Sale.updateOne(
      { _id: sale._id, customerId: customer._id, balanceDueAmount: { $gte: input.amount }, status: 'CONFIRMED' },
      {
        $inc: { paidAmount: input.amount, balanceDueAmount: -input.amount },
        $set: { paymentStatus: sale.balanceDueAmount === input.amount ? 'PAID' : 'PARTIALLY_PAID' },
      },
      { session }
    );
    if (update.modifiedCount !== 1) throw new BusinessError('Invoice balance changed; refresh and retry the payment', 409);
  }

  const paymentNumber = await getNextPaymentNumber(session);

  const [payment] = await Payment.create([{
    paymentNumber,
    customerId: customer._id,
    saleId: input.saleId ? new mongoose.Types.ObjectId(input.saleId) : undefined,
    invoiceNumber: invoiceNumberSnapshot,
    amount: input.amount,
    paymentDate: input.paymentDate ? new Date(input.paymentDate) : new Date(),
    paymentMode: input.paymentMode,
    referenceNumber: input.referenceNumber?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    createdBy: userId ? new mongoose.Types.ObjectId(userId) : undefined,
  }], { session });

      return payment;
    },
  });
}

/**
 * Retrieve payments with search and filtering
 */
export async function getPayments(options: PaymentFilterOptions = {}) {
  await connectToDatabase();

  const query: mongoose.QueryFilter<IPayment> = {};

  if (options.customerId && mongoose.Types.ObjectId.isValid(options.customerId)) {
    query.customerId = options.customerId;
  }

  if (options.saleId && mongoose.Types.ObjectId.isValid(options.saleId)) {
    query.saleId = options.saleId;
  }

  if (options.paymentMode && ['CASH', 'UPI_GPAY_PHONEPE', 'BANK_TRANSFER', 'CHEQUE', 'OTHER'].includes(options.paymentMode)) {
    query.paymentMode = options.paymentMode as PaymentMode;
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
