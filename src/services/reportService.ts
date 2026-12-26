import { connectToDatabase } from '@/lib/db/connection';
import InventoryItem from '@/models/InventoryItem';
import InventoryTransaction, { IInventoryTransaction } from '@/models/InventoryTransaction';
import Sale, { ISale } from '@/models/Sale';
import Payment, { IPayment } from '@/models/Payment';
import type { QueryFilter } from 'mongoose';
import Customer from '@/models/Customer';

/**
 * 1. Inventory & Valuation Report
 */
export async function getInventoryReport() {
  await connectToDatabase();

  const items = await InventoryItem.find({ isActive: true }).lean();

  let totalPieces = 0;
  let totalVolumeCft = 0;
  let totalVolumeCbm = 0;
  let totalEstimatedValue = 0;
  const woodTypeMap = new Map<string, { pieces: number; volumeCft: number; volumeCbm: number; estimatedValue: number }>();

  for (const item of items) {
    totalPieces += item.quantity;
    if (item.volumeUnit === 'CBM') totalVolumeCbm += item.totalVolume;
    else totalVolumeCft += item.totalVolume;

    const itemValuation =
      item.rateUnit === 'PER_CFT'
        ? (item.volumeUnit === 'CBM' ? item.totalVolume * 35.3146667 : item.totalVolume) * item.defaultSellingRate
        : item.rateUnit === 'PER_CBM'
          ? (item.volumeUnit === 'CFT' ? item.totalVolume / 35.3146667 : item.totalVolume) * item.defaultSellingRate
          : item.quantity * item.defaultSellingRate;

    totalEstimatedValue += itemValuation;

    const existing = woodTypeMap.get(item.woodType) || { pieces: 0, volumeCft: 0, volumeCbm: 0, estimatedValue: 0 };
    existing.pieces += item.quantity;
    if (item.volumeUnit === 'CBM') existing.volumeCbm += item.totalVolume;
    else existing.volumeCft += item.totalVolume;
    existing.estimatedValue += itemValuation;
    woodTypeMap.set(item.woodType, existing);
  }

  const woodTypeBreakdown = Array.from(woodTypeMap.entries()).map(([woodType, stats]) => ({
    woodType,
    pieces: stats.pieces,
    volumeCft: Number(stats.volumeCft.toFixed(3)),
    volumeCbm: Number(stats.volumeCbm.toFixed(3)),
    estimatedValue: Number(stats.estimatedValue.toFixed(2)),
  }));

  return {
    totalPieces,
    totalVolumeCft: Number(totalVolumeCft.toFixed(3)),
    totalVolumeCbm: Number(totalVolumeCbm.toFixed(3)),
    totalEstimatedValue: Number(totalEstimatedValue.toFixed(2)),
    woodTypeBreakdown,
    items,
  };
}

/**
 * 2. Sales Analytics Report (with optional date range)
 */
export async function getSalesReport(startDate?: string, endDate?: string) {
  await connectToDatabase();

  const query: QueryFilter<ISale> = { status: 'CONFIRMED' };
  if (startDate || endDate) {
    query.saleDate = {};
    if (startDate) query.saleDate.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.saleDate.$lte = end;
    }
  }

  const sales = await Sale.find(query).sort({ saleDate: -1 }).lean();

  let totalInvoicedAmount = 0;
  let totalTaxableAmount = 0;
  let totalTaxAmount = 0;
  let totalPaidAmount = 0;
  let totalBalanceDue = 0;

  for (const s of sales) {
    totalInvoicedAmount += s.grandTotalAmount;
    totalTaxableAmount += s.subtotalTaxableAmount;
    totalTaxAmount += s.totalTaxAmount;
    totalPaidAmount += s.paidAmount;
    totalBalanceDue += s.balanceDueAmount;
  }

  return {
    salesCount: sales.length,
    totalInvoicedAmount: Number(totalInvoicedAmount.toFixed(2)),
    totalTaxableAmount: Number(totalTaxableAmount.toFixed(2)),
    totalTaxAmount: Number(totalTaxAmount.toFixed(2)),
    totalPaidAmount: Number(totalPaidAmount.toFixed(2)),
    totalBalanceDue: Number(totalBalanceDue.toFixed(2)),
    sales,
  };
}

/**
 * 3. Payment Collections Report (with breakdown by payment mode)
 */
export async function getPaymentsReport(startDate?: string, endDate?: string) {
  await connectToDatabase();

  const query: QueryFilter<IPayment> = {};
  if (startDate || endDate) {
    query.paymentDate = {};
    if (startDate) query.paymentDate.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.paymentDate.$lte = end;
    }
  }

  const payments = await Payment.find(query)
    .sort({ paymentDate: -1 })
    .populate('customerId', 'name phone')
    .lean();

  let totalCollected = 0;
  const modeMap = new Map<string, number>();

  for (const p of payments) {
    totalCollected += p.amount;
    const existing = modeMap.get(p.paymentMode) || 0;
    modeMap.set(p.paymentMode, existing + p.amount);
  }

  const modeBreakdown = Array.from(modeMap.entries()).map(([mode, amount]) => ({
    mode,
    amount: Number(amount.toFixed(2)),
  }));

  return {
    paymentsCount: payments.length,
    totalCollected: Number(totalCollected.toFixed(2)),
    modeBreakdown,
    payments,
  };
}

/**
 * 4. Stock Movement & Audit Ledger Report
 */
export async function getStockMovementReport(startDate?: string, endDate?: string) {
  await connectToDatabase();

  const query: QueryFilter<IInventoryTransaction> = {};
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.createdAt.$lte = end;
    }
  }

  const transactions = await InventoryTransaction.find(query)
    .sort({ createdAt: -1 })
    .populate('itemId', 'itemCode woodType timberType')
    .lean();

  let totalStockInPieces = 0;
  let totalSoldPieces = 0;
  let totalDamagedPieces = 0;

  for (const tx of transactions) {
    if (tx.transactionType === 'STOCK_IN') {
      totalStockInPieces += tx.quantityChange;
    } else if (tx.transactionType === 'SALE') {
      totalSoldPieces += Math.abs(tx.quantityChange);
    } else if (tx.transactionType === 'DAMAGED_LOST') {
      totalDamagedPieces += Math.abs(tx.quantityChange);
    }
  }

  return {
    transactionsCount: transactions.length,
    totalStockInPieces,
    totalSoldPieces,
    totalDamagedPieces,
    transactions,
  };
}

/**
 * 5. Live Dashboard Executive Summary KPIs
 */
export async function getDashboardSummary() {
  await connectToDatabase();

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [todaySales, monthSales, allSales, allPayments, items, customers] = await Promise.all([
    Sale.find({ status: 'CONFIRMED', saleDate: { $gte: startOfDay } }).lean(),
    Sale.find({ status: 'CONFIRMED', saleDate: { $gte: startOfMonth } }).lean(),
    Sale.find({ status: 'CONFIRMED' }).lean(),
    Payment.find().lean(),
    InventoryItem.find({ isActive: true }).lean(),
    Customer.find({ isActive: true }).lean(),
  ]);

  const todayRevenue = todaySales.reduce((acc, s) => acc + s.grandTotalAmount, 0);
  const monthRevenue = monthSales.reduce((acc, s) => acc + s.grandTotalAmount, 0);
  const totalBilled = allSales.reduce((acc, s) => acc + s.grandTotalAmount, 0);
  const totalPaid = allPayments.reduce((acc, p) => acc + p.amount, 0);
  const totalReceivables = Math.max(0, totalBilled - totalPaid);

  let totalStockPieces = 0;
  let totalVolumeCft = 0;
  let totalVolumeCbm = 0;
  let lowStockCount = 0;

  for (const item of items) {
    totalStockPieces += item.quantity;
    if (item.volumeUnit === 'CBM') totalVolumeCbm += item.totalVolume;
    else totalVolumeCft += item.totalVolume;
    if (item.quantity <= (item.lowStockThreshold ?? 5)) {
      lowStockCount += 1;
    }
  }

  return {
    todayRevenue: Number(todayRevenue.toFixed(2)),
    monthRevenue: Number(monthRevenue.toFixed(2)),
    totalReceivables: Number(totalReceivables.toFixed(2)),
    totalStockPieces,
    totalVolumeCft: Number(totalVolumeCft.toFixed(3)),
    totalVolumeCbm: Number(totalVolumeCbm.toFixed(3)),
    lowStockCount,
    activeCustomersCount: customers.length,
    totalSalesCount: allSales.length,
  };
}
