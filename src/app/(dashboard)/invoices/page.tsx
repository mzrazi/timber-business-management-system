'use client';

import type { ApiSale } from '@/types/api';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  FileText,
  Printer,
  Search,
  Calendar,
  ArrowUpRight,
  TrendingUp,
  CreditCard,
  Clock,
} from 'lucide-react';

export default function InvoicesArchivePage() {
  const [invoices, setInvoices] = useState<ApiSale[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInvoices = useCallback(async () => {
    try {
      const res = await fetch('/api/sales');
      setError(null);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to load invoices.');
        setIsLoading(false);
        return;
      }

      setInvoices(data.sales || []);
    } catch {
      setError('Network error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void fetchInvoices();
    });
    return () => { active = false; };
  }, [fetchInvoices]);

  const filtered = invoices.filter((inv) => {
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchInv = inv.invoiceNumber?.toLowerCase().includes(q);
      const matchCust = inv.customerSnapshot?.name?.toLowerCase().includes(q);
      const matchPhone = inv.customerSnapshot?.phone?.includes(q);
      if (!matchInv && !matchCust && !matchPhone) return false;
    }
    return true;
  });

  const totalInvoiced = invoices.reduce((acc, i) => acc + (i.grandTotalAmount || 0), 0);
  const totalPaid = invoices.reduce((acc, i) => acc + (i.paidAmount || 0), 0);
  const totalBalance = invoices.reduce((acc, i) => acc + (i.balanceDueAmount || 0), 0);

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
            GST Invoices Archive
          </h1>
          <p className="text-sm text-stone-600">
            Official tax invoices, printable documents, and invoice records
          </p>
        </div>

        <Link href="/sales/new">
          <Button variant="default" className="h-10 text-xs font-semibold shadow-sm">
            <FileText className="w-4 h-4 mr-1.5" />
            Generate New Invoice
          </Button>
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Total Invoiced
              </p>
              <h3 className="text-2xl font-bold text-stone-900 mt-1">
                {formatCurrency(totalInvoiced)}
              </h3>
              <p className="text-[10px] text-stone-400 mt-0.5">{invoices.length} invoices</p>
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
                Total Paid
              </p>
              <h3 className="text-2xl font-bold text-emerald-800 mt-1">
                {formatCurrency(totalPaid)}
              </h3>
              <p className="text-[10px] text-stone-400 mt-0.5">Collected payments</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-300 bg-amber-50/50">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider">
                Total Outstanding
              </p>
              <h3 className="text-2xl font-black text-red-700 mt-1">
                {formatCurrency(totalBalance)}
              </h3>
              <p className="text-[10px] text-amber-900 mt-0.5">Pending dues</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-200/80 text-amber-900 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search Bar */}
      <div className="flex items-center justify-between">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search invoice #, customer name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-10 pl-9 pr-4 rounded-lg border border-stone-300 bg-white text-xs text-stone-900 focus:border-emerald-700 focus:outline-none placeholder:text-stone-400"
          />
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-100/80 border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-600 font-semibold">
              <tr>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Billed Customer</th>
                <th className="px-4 py-3 text-right">Taxable Subtotal</th>
                <th className="px-4 py-3 text-right">GST Total</th>
                <th className="px-4 py-3 text-right">Grand Total</th>
                <th className="px-4 py-3 text-right">Balance Due</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-stone-800">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-stone-400 text-sm">
                    <FileText className="w-8 h-8 mx-auto mb-2 animate-pulse opacity-50" />
                    Loading invoices archive...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-stone-400 text-sm">
                    <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No invoices found.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr key={inv._id} className="hover:bg-stone-50/80 transition-colors">
                    {/* Invoice Number */}
                    <td className="px-4 py-3 font-mono font-bold text-xs text-stone-900">
                      <Link
                        href={`/sales/${inv._id}`}
                        className="text-emerald-800 hover:underline"
                      >
                        {inv.invoiceNumber}
                      </Link>
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3 text-xs text-stone-600 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-stone-400" />
                        <span>{formatDate(inv.saleDate)}</span>
                      </div>
                    </td>

                    {/* Customer */}
                    <td className="px-4 py-3">
                      <div className="font-bold text-stone-900 text-xs">
                        {inv.customerSnapshot?.name}
                      </div>
                      <span className="text-[10px] text-stone-400 font-mono">
                        {inv.customerSnapshot?.phone}
                      </span>
                    </td>

                    {/* Taxable */}
                    <td className="px-4 py-3 text-right font-mono text-xs text-stone-600">
                      {formatCurrency(inv.subtotalTaxableAmount)}
                    </td>

                    {/* GST Total */}
                    <td className="px-4 py-3 text-right font-mono text-xs text-stone-600">
                      {formatCurrency(inv.totalTaxAmount)}
                    </td>

                    {/* Grand Total */}
                    <td className="px-4 py-3 text-right font-mono font-bold text-xs text-stone-900">
                      {formatCurrency(inv.grandTotalAmount)}
                    </td>

                    {/* Balance */}
                    <td className="px-4 py-3 text-right font-mono text-xs font-bold text-red-700">
                      {formatCurrency(inv.balanceDueAmount)}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                          inv.paymentStatus === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800'
                            : inv.paymentStatus === 'PARTIALLY_PAID'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {inv.paymentStatus}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <Link href={`/invoices/${inv._id}/print`} target="_blank">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2.5 text-xs font-semibold"
                          title="Print / Download PDF Invoice"
                        >
                          <Printer className="w-3.5 h-3.5 mr-1" />
                          Print
                        </Button>
                      </Link>

                      <Link href={`/sales/${inv._id}`}>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2 text-xs"
                          title="View Sale Breakdown"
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
