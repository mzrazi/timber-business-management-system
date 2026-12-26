'use client';

import type { ApiSale } from '@/types/api';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  ShoppingCart,
  PlusCircle,
  Search,
  Calendar,
  ArrowUpRight,
  TrendingUp,
    Clock,
  CheckCircle2,
} from 'lucide-react';

export default function SalesPage() {
  const [sales, setSales] = useState<ApiSale[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'PARTIALLY_PAID' | 'UNPAID'>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSales = useCallback(async () => {
    try {
      const res = await fetch('/api/sales');
      setError(null);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to load sales.');
        setIsLoading(false);
        return;
      }

      setSales(data.sales || []);
    } catch {
      setError('Network error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void fetchSales();
    });
    return () => { active = false; };
  }, [fetchSales]);

  // Aggregate Metrics
  const totalSalesAmount = sales.reduce((acc, s) => acc + (s.grandTotalAmount || 0), 0);
  const totalCollectedAmount = sales.reduce((acc, s) => acc + (s.paidAmount || 0), 0);
  const totalDueAmount = sales.reduce((acc, s) => acc + (s.balanceDueAmount || 0), 0);
  const totalCount = sales.length;

  const filteredSales = sales.filter((s) => {
    if (statusFilter !== 'ALL' && s.paymentStatus !== statusFilter) {
      return false;
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchInv = s.invoiceNumber.toLowerCase().includes(q);
      const matchCust = s.customerSnapshot?.name?.toLowerCase().includes(q);
      const matchPhone = s.customerSnapshot?.phone?.includes(q);
      if (!matchInv && !matchCust && !matchPhone) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
            Sales & Invoice Ledger
          </h1>
          <p className="text-sm text-stone-600">
            Recorded timber sales, GST invoices, collected payments, and pending dues
          </p>
        </div>

        <Link href="/sales/new">
          <Button variant="default" className="h-10 text-xs font-semibold shadow-sm">
            <PlusCircle className="w-4 h-4 mr-1.5" />
            New Sale / Invoice
          </Button>
        </Link>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Total Invoiced Value
              </p>
              <h3 className="text-2xl font-bold text-stone-900 mt-1">
                {formatCurrency(totalSalesAmount)}
              </h3>
              <p className="text-[10px] text-stone-400 mt-0.5">{totalCount} invoices total</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Payments Collected
              </p>
              <h3 className="text-2xl font-bold text-emerald-800 mt-1">
                {formatCurrency(totalCollectedAmount)}
              </h3>
              <p className="text-[10px] text-stone-400 mt-0.5">Received to date</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider">
                Outstanding Balance Due
              </p>
              <h3 className="text-2xl font-bold text-red-700 mt-1">
                {formatCurrency(totalDueAmount)}
              </h3>
              <p className="text-[10px] text-stone-500 mt-0.5">Pending receivables</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Active Invoices
              </p>
              <h3 className="text-2xl font-bold text-stone-900 mt-1">{totalCount} sales</h3>
              <p className="text-[10px] text-stone-400 mt-0.5">Confirmed records</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-800 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search invoice #, customer name, phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-10 pl-9 pr-4 rounded-lg border border-stone-300 bg-white text-xs text-stone-900 focus:border-emerald-700 focus:outline-none placeholder:text-stone-400"
          />
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
        </div>

        <div className="flex bg-stone-200 p-1 rounded-lg border border-stone-300 text-xs shrink-0 overflow-x-auto w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1 rounded font-medium cursor-pointer transition-colors ${
              statusFilter === 'ALL'
                ? 'bg-emerald-800 text-white shadow-xs font-semibold'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('PAID')}
            className={`px-3 py-1 rounded font-medium cursor-pointer transition-colors ${
              statusFilter === 'PAID'
                ? 'bg-emerald-800 text-white shadow-xs font-semibold'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            Paid
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('PARTIALLY_PAID')}
            className={`px-3 py-1 rounded font-medium cursor-pointer transition-colors ${
              statusFilter === 'PARTIALLY_PAID'
                ? 'bg-emerald-800 text-white shadow-xs font-semibold'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            Partially Paid
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('UNPAID')}
            className={`px-3 py-1 rounded font-medium cursor-pointer transition-colors ${
              statusFilter === 'UNPAID'
                ? 'bg-emerald-800 text-white shadow-xs font-semibold'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            Unpaid
          </button>
        </div>
      </div>

      {/* Sales Table */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-100/80 border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-600 font-semibold">
              <tr>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3 text-right">Items</th>
                <th className="px-4 py-3 text-right">Taxable Amount</th>
                <th className="px-4 py-3 text-right">Grand Total</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Balance Due</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-stone-800">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-stone-400 text-sm">
                    <ShoppingCart className="w-8 h-8 mx-auto mb-2 animate-pulse opacity-50" />
                    Loading sales records...
                  </td>
                </tr>
              ) : filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-12 text-center text-stone-400 text-sm">
                    <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No sales invoices found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale) => (
                  <tr key={sale._id} className="hover:bg-stone-50/80 transition-colors">
                    {/* Invoice Number */}
                    <td className="px-4 py-3 font-mono font-bold text-xs text-stone-900">
                      <Link
                        href={`/sales/${sale._id}`}
                        className="text-emerald-800 hover:underline"
                      >
                        {sale.invoiceNumber}
                      </Link>
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3 text-xs text-stone-600 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-stone-400" />
                        <span>{formatDate(sale.saleDate)}</span>
                      </div>
                    </td>

                    {/* Customer */}
                    <td className="px-4 py-3">
                      <Link
                        href={`/customers/${sale.customerId}`}
                        className="font-bold text-stone-900 text-xs hover:text-emerald-800 hover:underline block"
                      >
                        {sale.customerSnapshot?.name}
                      </Link>
                      <span className="text-[10px] text-stone-400 font-mono">
                        {sale.customerSnapshot?.phone}
                      </span>
                    </td>

                    {/* Items count */}
                    <td className="px-4 py-3 text-right font-mono text-xs text-stone-600">
                      {sale.items?.length || 0}
                    </td>

                    {/* Taxable */}
                    <td className="px-4 py-3 text-right font-mono text-xs text-stone-600">
                      {formatCurrency(sale.subtotalTaxableAmount)}
                    </td>

                    {/* Grand Total */}
                    <td className="px-4 py-3 text-right font-mono font-bold text-xs text-stone-900">
                      {formatCurrency(sale.grandTotalAmount)}
                    </td>

                    {/* Paid */}
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-emerald-700">
                      {formatCurrency(sale.paidAmount)}
                    </td>

                    {/* Balance */}
                    <td className="px-4 py-3 text-right font-mono text-xs font-bold text-red-700">
                      {formatCurrency(sale.balanceDueAmount)}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                          sale.paymentStatus === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800'
                            : sale.paymentStatus === 'PARTIALLY_PAID'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {sale.paymentStatus}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Link href={`/sales/${sale._id}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2 text-xs"
                          title="View Sale & Invoice"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
