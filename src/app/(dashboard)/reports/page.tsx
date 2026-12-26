'use client';

import type { ApiReport } from '@/types/api';

import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatCurrency, formatDate, formatVolume } from '@/lib/utils';
import {
  BarChart3,
  Package,
  ShoppingCart,
  CreditCard,
  Layers,
    Filter,
  RefreshCw,
    } from 'lucide-react';

type ReportType = 'INVENTORY' | 'SALES' | 'PAYMENTS' | 'MOVEMENT';

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState<ReportType>('INVENTORY');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const [reportData, setReportData] = useState<ApiReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const typeParam = activeReport.toLowerCase();
    let url = `/api/reports?type=${typeParam}`;
    if (startDate) url += `&startDate=${startDate}`;
    if (endDate) url += `&endDate=${endDate}`;

    try {
      const res = await fetch(url);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to load report.');
        setIsLoading(false);
        return;
      }

      setReportData(data.data);
    } catch {
      setError('Network error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [activeReport, startDate, endDate]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void fetchReport();
    });
    return () => { active = false; };
  }, [fetchReport]);

  const handleQuickDateFilter = (preset: 'TODAY' | 'MONTH' | 'ALL') => {
    const now = new Date();
    if (preset === 'TODAY') {
      const todayStr = now.toISOString().split('T')[0];
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (preset === 'MONTH') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const todayStr = now.toISOString().split('T')[0];
      setStartDate(firstDay);
      setEndDate(todayStr);
    } else {
      setStartDate('');
      setEndDate('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
            Business Reports & Analytics
          </h1>
          <p className="text-sm text-stone-600">
            Stock valuation, revenue analytics, payment mode collections, and inventory movement logs
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={fetchReport}
          className="h-9 px-3 text-xs border-stone-300 bg-white"
        >
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh Report
        </Button>
      </div>

      {/* Report Categories Tabs */}
      <div className="flex bg-stone-200 p-1 rounded-xl w-full sm:w-auto border border-stone-300 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveReport('INVENTORY')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeReport === 'INVENTORY'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-stone-700 hover:text-stone-900'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Stock & Valuation</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveReport('SALES')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeReport === 'SALES'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-stone-700 hover:text-stone-900'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Sales & Revenue</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveReport('PAYMENTS')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeReport === 'PAYMENTS'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-stone-700 hover:text-stone-900'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Payment Collections</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveReport('MOVEMENT')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeReport === 'MOVEMENT'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-stone-700 hover:text-stone-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Stock Movement Ledger</span>
        </button>
      </div>

      {/* Date Filter Bar (for Sales, Payments, Movements) */}
      {activeReport !== 'INVENTORY' && (
        <Card className="border-stone-200 bg-white p-3.5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-stone-500" />
              <span className="font-semibold text-stone-700">Date Range:</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 rounded border border-stone-300 bg-stone-50 px-2 text-xs"
                />
                <span className="text-stone-400">to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 rounded border border-stone-300 bg-stone-50 px-2 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleQuickDateFilter('TODAY')}
                className="px-2.5 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-medium cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => handleQuickDateFilter('MONTH')}
                className="px-2.5 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-medium cursor-pointer"
              >
                This Month
              </button>
              <button
                type="button"
                onClick={() => handleQuickDateFilter('ALL')}
                className="px-2.5 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 font-medium cursor-pointer"
              >
                All Time
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* Report Body Content */}
      {isLoading ? (
        <Card className="p-12 text-center text-stone-400 text-sm">
          <BarChart3 className="w-8 h-8 mx-auto mb-2 animate-pulse opacity-50" />
          Compiling business report...
        </Card>
      ) : error ? (
        <Card className="p-8 text-center bg-red-50 border-red-200 text-red-700 text-sm">
          {error}
        </Card>
      ) : (
        <div className="space-y-6">
          {/* 1. Inventory & Valuation Report View */}
          {activeReport === 'INVENTORY' && reportData && (
            <div className="space-y-6">
              {/* Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card className="bg-white border-stone-200">
                  <CardContent className="p-4">
                    <p className="text-[11px] font-semibold text-stone-500 uppercase">
                      Total On-Hand Stock
                    </p>
                    <h3 className="text-2xl font-bold text-stone-900 mt-1">
                      {reportData.totalPieces} pieces
                    </h3>
                  </CardContent>
                </Card>

                <Card className="bg-white border-stone-200">
                  <CardContent className="p-4">
                    <p className="text-[11px] font-semibold text-stone-500 uppercase">
                      Total Timber Volume
                    </p>
                    <h3 className="text-2xl font-bold text-stone-900 mt-1">
                      {formatVolume(reportData.totalVolumeCft, 'CFT')} · {formatVolume(reportData.totalVolumeCbm, 'CBM')}
                    </h3>
                  </CardContent>
                </Card>

                <Card className="bg-emerald-900 text-white border-emerald-950">
                  <CardContent className="p-4">
                    <p className="text-[11px] font-semibold text-amber-200 uppercase">
                      Estimated Inventory Valuation
                    </p>
                    <h3 className="text-2xl font-black text-amber-100 mt-1">
                      {formatCurrency(reportData.totalEstimatedValue)}
                    </h3>
                  </CardContent>
                </Card>
              </div>

              {/* Wood Species Breakdown Table */}
              <Card className="border-stone-200 bg-white overflow-hidden shadow-sm">
                <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50">
                  <CardTitle className="text-sm font-bold text-stone-900">
                    Stock Breakdown by Wood Species
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-stone-100/80 border-b border-stone-200 text-[10px] uppercase font-semibold text-stone-600">
                        <tr>
                          <th className="px-4 py-3">Wood Species</th>
                          <th className="px-4 py-3 text-center">Pieces Count</th>
                          <th className="px-4 py-3 text-right">Volume (CFT)</th>
                          <th className="px-4 py-3 text-right">Volume (CBM)</th>
                          <th className="px-4 py-3 text-right">Estimated Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-stone-800">
                        {reportData.woodTypeBreakdown?.map((wt, idx: number) => (
                          <tr key={idx} className="hover:bg-stone-50">
                            <td className="px-4 py-3 font-semibold text-stone-900">
                              {wt.woodType}
                            </td>
                            <td className="px-4 py-3 text-center font-mono">
                              {wt.pieces} pcs
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-medium">
                              {formatVolume(wt.volumeCft, 'CFT')}
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-medium">
                              {formatVolume(wt.volumeCbm, 'CBM')}
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-emerald-800">
                              {formatCurrency(wt.estimatedValue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* 2. Sales Analytics Report View */}
          {activeReport === 'SALES' && reportData && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-white border-stone-200">
                  <CardContent className="p-4">
                    <p className="text-[11px] font-semibold text-stone-500 uppercase">
                      Invoices Count
                    </p>
                    <h3 className="text-2xl font-bold text-stone-900 mt-1">
                      {reportData.salesCount} sales
                    </h3>
                  </CardContent>
                </Card>

                <Card className="bg-white border-stone-200">
                  <CardContent className="p-4">
                    <p className="text-[11px] font-semibold text-stone-500 uppercase">
                      Taxable Sales Value
                    </p>
                    <h3 className="text-2xl font-bold text-stone-900 mt-1">
                      {formatCurrency(reportData.totalTaxableAmount)}
                    </h3>
                  </CardContent>
                </Card>

                <Card className="bg-white border-stone-200">
                  <CardContent className="p-4">
                    <p className="text-[11px] font-semibold text-stone-500 uppercase">
                      Total GST Billed
                    </p>
                    <h3 className="text-2xl font-bold text-stone-900 mt-1">
                      {formatCurrency(reportData.totalTaxAmount)}
                    </h3>
                  </CardContent>
                </Card>

                <Card className="bg-emerald-900 text-white border-emerald-950">
                  <CardContent className="p-4">
                    <p className="text-[11px] font-semibold text-amber-200 uppercase">
                      Total Revenue (Grand Total)
                    </p>
                    <h3 className="text-2xl font-black text-amber-100 mt-1">
                      {formatCurrency(reportData.totalInvoicedAmount)}
                    </h3>
                  </CardContent>
                </Card>
              </div>

              {/* Sales List */}
              <Card className="border-stone-200 bg-white overflow-hidden shadow-sm">
                <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50">
                  <CardTitle className="text-sm font-bold text-stone-900">
                    Sales Invoices Log ({reportData.salesCount})
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-stone-100/80 border-b border-stone-200 text-[10px] uppercase font-semibold text-stone-600">
                        <tr>
                          <th className="px-4 py-3">Invoice #</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3 text-right">Taxable</th>
                          <th className="px-4 py-3 text-right">GST</th>
                          <th className="px-4 py-3 text-right">Grand Total</th>
                          <th className="px-4 py-3 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-stone-800">
                        {reportData.sales?.map((s) => (
                          <tr key={s._id} className="hover:bg-stone-50">
                            <td className="px-4 py-2.5 font-mono font-bold">{s.invoiceNumber}</td>
                            <td className="px-4 py-2.5 text-stone-600">{formatDate(s.saleDate)}</td>
                            <td className="px-4 py-2.5 font-medium">{s.customerSnapshot?.name}</td>
                            <td className="px-4 py-2.5 text-right font-mono">{formatCurrency(s.subtotalTaxableAmount)}</td>
                            <td className="px-4 py-2.5 text-right font-mono">{formatCurrency(s.totalTaxAmount)}</td>
                            <td className="px-4 py-2.5 text-right font-mono font-bold">{formatCurrency(s.grandTotalAmount)}</td>
                            <td className="px-4 py-2.5 text-center font-bold text-[10px]">{s.paymentStatus}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* 3. Payment Collections Report View */}
          {activeReport === 'PAYMENTS' && reportData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Card className="bg-emerald-900 text-white border-emerald-950">
                  <CardContent className="p-4">
                    <p className="text-[11px] font-semibold text-amber-200 uppercase">
                      Total Collections Received
                    </p>
                    <h3 className="text-3xl font-black text-amber-100 mt-1">
                      {formatCurrency(reportData.totalCollected)}
                    </h3>
                    <p className="text-xs text-stone-300 mt-1">{reportData.paymentsCount} receipts recorded</p>
                  </CardContent>
                </Card>

                {/* Mode Breakdown */}
                <Card className="bg-white border-stone-200">
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-xs font-bold text-stone-500 uppercase">
                      Breakdown by Payment Mode
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-1 space-y-1.5 text-xs">
                    {reportData.modeBreakdown?.map((m, idx: number) => (
                      <div key={idx} className="flex justify-between items-center py-1 border-b border-stone-100 last:border-none">
                        <span className="font-semibold text-stone-700">{m.mode}</span>
                        <span className="font-mono font-bold text-emerald-800">{formatCurrency(m.amount)}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

              {/* Receipts List */}
              <Card className="border-stone-200 bg-white overflow-hidden shadow-sm">
                <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50">
                  <CardTitle className="text-sm font-bold text-stone-900">
                    Payment Receipts Log ({reportData.paymentsCount})
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-stone-100/80 border-b border-stone-200 text-[10px] uppercase font-semibold text-stone-600">
                        <tr>
                          <th className="px-4 py-3">Receipt #</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Mode</th>
                          <th className="px-4 py-3">Invoice</th>
                          <th className="px-4 py-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-stone-800">
                        {reportData.payments?.map((p) => (
                          <tr key={p._id} className="hover:bg-stone-50">
                            <td className="px-4 py-2.5 font-mono font-bold">{p.paymentNumber}</td>
                            <td className="px-4 py-2.5 text-stone-600">{formatDate(p.paymentDate)}</td>
                            <td className="px-4 py-2.5 font-medium">{p.customerId?.name}</td>
                            <td className="px-4 py-2.5">{p.paymentMode}</td>
                            <td className="px-4 py-2.5 font-mono">{p.invoiceNumber || 'On-Account'}</td>
                            <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-800">
                              {formatCurrency(p.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* 4. Stock Movement Ledger Report View */}
          {activeReport === 'MOVEMENT' && reportData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card className="bg-white border-stone-200">
                  <CardContent className="p-4">
                    <p className="text-[11px] font-semibold text-emerald-800 uppercase">
                      Total Stock Inflow (+)
                    </p>
                    <h3 className="text-2xl font-bold text-emerald-900 mt-1">
                      +{reportData.totalStockInPieces} pcs
                    </h3>
                  </CardContent>
                </Card>

                <Card className="bg-white border-stone-200">
                  <CardContent className="p-4">
                    <p className="text-[11px] font-semibold text-blue-800 uppercase">
                      Total Timber Sold (-)
                    </p>
                    <h3 className="text-2xl font-bold text-blue-900 mt-1">
                      -{reportData.totalSoldPieces} pcs
                    </h3>
                  </CardContent>
                </Card>

                <Card className="bg-white border-stone-200">
                  <CardContent className="p-4">
                    <p className="text-[11px] font-semibold text-red-800 uppercase">
                      Damaged / Decayed Loss (-)
                    </p>
                    <h3 className="text-2xl font-bold text-red-900 mt-1">
                      -{reportData.totalDamagedPieces} pcs
                    </h3>
                  </CardContent>
                </Card>
              </div>

              {/* Transactions Ledger */}
              <Card className="border-stone-200 bg-white overflow-hidden shadow-sm">
                <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50">
                  <CardTitle className="text-sm font-bold text-stone-900">
                    Stock Audit Log ({reportData.transactionsCount} entries)
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-stone-100/80 border-b border-stone-200 text-[10px] uppercase font-semibold text-stone-600">
                        <tr>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Item Code / Species</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3 text-center">Qty Change</th>
                          <th className="px-4 py-3 text-center">Stock: Before → After</th>
                          <th className="px-4 py-3">Reason / Ref</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-stone-800">
                        {reportData.transactions?.map((tx) => (
                          <tr key={tx._id} className="hover:bg-stone-50">
                            <td className="px-4 py-2.5 text-stone-600 whitespace-nowrap">
                              {formatDate(tx.createdAt)}
                            </td>
                            <td className="px-4 py-2.5 font-mono">
                              <span className="font-bold text-stone-900">{tx.itemId?.itemCode}</span>{' '}
                              <span className="text-stone-500">({tx.itemId?.woodType})</span>
                            </td>
                            <td className="px-4 py-2.5 font-bold text-[10px]">{tx.transactionType}</td>
                            <td className="px-4 py-2.5 text-center font-mono font-bold">
                              {tx.quantityChange > 0 ? `+${tx.quantityChange}` : tx.quantityChange} pcs
                            </td>
                            <td className="px-4 py-2.5 text-center font-mono text-stone-600">
                              {tx.quantityBefore} → {tx.quantityAfter} pcs
                            </td>
                            <td className="px-4 py-2.5 text-stone-600 truncate max-w-xs">
                              {tx.reason || tx.referenceType}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
