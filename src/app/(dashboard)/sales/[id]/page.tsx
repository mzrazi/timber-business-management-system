'use client';

import type { ApiSale, ApiPayment } from '@/types/api';
import { paymentRecordHref } from '@/lib/client/paymentLinks';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { formatCurrency, formatDate, formatVolume } from '@/lib/utils';
import {
  ArrowLeft,
  Printer,
  CreditCard,
  Calendar,
  Phone,
          Box,
  Cylinder,
  FileText,
} from 'lucide-react';

export default function SaleDetailPage() {
  const params = useParams();
  const saleId = params.id as string;

  const [sale, setSale] = useState<ApiSale | null>(null);
  const [payments, setPayments] = useState<ApiPayment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSaleData = useCallback(async () => {
    try {
      const res = await fetch(`/api/sales/${saleId}`);
      setError(null);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to fetch sale details.');
        setIsLoading(false);
        return;
      }

      setSale(data.sale);
      setPayments(data.payments || []);
    } catch {
      setError('Network error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [saleId]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active && saleId) void fetchSaleData();
    });
    return () => { active = false; };
  }, [saleId, fetchSaleData]);

  if (isLoading) {
    return (
      <div className="p-12 text-center text-stone-400 text-sm">
        <FileText className="w-8 h-8 mx-auto mb-2 animate-pulse opacity-50" />
        Loading sale record and invoice data...
      </div>
    );
  }

  if (error || !sale) {
    return (
      <div className="p-8 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm space-y-3">
        <p>{error || 'Sale record not found'}</p>
        <Link href="/sales">
          <Button variant="outline" size="sm">
            Back to Sales
          </Button>
        </Link>
      </div>
    );
  }

  const paymentHref = paymentRecordHref(sale._id, sale.customerId);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/sales">
            <Button variant="ghost" size="sm" className="h-9 px-2 text-stone-600">
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-mono font-bold text-stone-900 tracking-tight">
                {sale.invoiceNumber}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                  sale.paymentStatus === 'PAID'
                    ? 'bg-emerald-100 text-emerald-800'
                    : sale.paymentStatus === 'PARTIALLY_PAID'
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {sale.paymentStatus}
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Issued on {formatDate(sale.saleDate)} • Tax Type: {sale.taxType}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {sale.balanceDueAmount > 0 && paymentHref && (
            <Link href={paymentHref}>
              <Button variant="default" size="sm" className="text-xs font-semibold">
                <CreditCard className="w-3.5 h-3.5 mr-1" />
                Record Payment
              </Button>
            </Link>
          )}

          <Link href={`/invoices/${sale._id}/print`} target="_blank">
            <Button variant="outline" size="sm" className="text-xs font-semibold">
              <Printer className="w-3.5 h-3.5 mr-1" />
              Print GST Invoice
            </Button>
          </Link>
        </div>
      </div>

      {/* Overview Information Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Customer Snapshot */}
        <Card className="border-stone-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-stone-600" />
              <span>Customer Snapshot</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-xs pt-2">
            <div className="font-bold text-sm text-stone-900">
              {sale.customerSnapshot?.name}
            </div>
            <div className="text-stone-600 font-mono">
              Phone: {sale.customerSnapshot?.phone}
            </div>
            {sale.customerSnapshot?.gstin && (
              <div className="font-mono text-emerald-800 font-semibold">
                GSTIN: {sale.customerSnapshot.gstin}
              </div>
            )}
            <div className="text-stone-500 pt-1">
              {sale.customerSnapshot?.address?.city || sale.customerSnapshot?.address?.street || 'Kerala'}
            </div>
          </CardContent>
        </Card>

        {/* Invoice Summary */}
        <Card className="border-stone-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-stone-600" />
              <span>Invoice Breakdown</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs pt-2">
            <div className="flex justify-between">
              <span className="text-stone-500">Taxable Subtotal:</span>
              <span className="font-mono font-medium">{formatCurrency(sale.subtotalTaxableAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Total GST ({sale.taxType}):</span>
              <span className="font-mono font-medium">{formatCurrency(sale.totalTaxAmount)}</span>
            </div>
            <div className="flex justify-between font-bold text-stone-900 pt-1 border-t border-stone-100">
              <span>Grand Total:</span>
              <span className="font-mono text-emerald-800 text-sm">{formatCurrency(sale.grandTotalAmount)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Payment Balance */}
        <Card className="border-stone-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-stone-600" />
              <span>Payment Status</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-xs pt-2">
            <div className="flex justify-between">
              <span className="text-stone-500">Amount Paid:</span>
              <span className="font-mono font-bold text-emerald-700">{formatCurrency(sale.paidAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Balance Due:</span>
              <span className="font-mono font-bold text-red-700">{formatCurrency(sale.balanceDueAmount)}</span>
            </div>
            <div className="flex justify-between text-stone-500 pt-1 border-t border-stone-100">
              <span>Settlement:</span>
              <span className="font-semibold text-stone-800">
                {sale.balanceDueAmount === 0 ? 'Fully Paid' : `${formatCurrency(sale.balanceDueAmount)} Pending`}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Line Items Table */}
      <Card className="border-stone-300 shadow-sm bg-white overflow-hidden">
        <CardHeader className="border-b border-stone-200 bg-stone-50/80 p-4">
          <CardTitle className="text-sm font-bold text-stone-900">
            Purchased Timber Items ({sale.items?.length || 0})
          </CardTitle>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-100/70 border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-600 font-semibold">
                <tr>
                  <th className="px-4 py-2.5">Item Description</th>
                  <th className="px-4 py-2.5 text-center">Type</th>
                  <th className="px-4 py-2.5 text-center">Qty</th>
                  <th className="px-4 py-2.5 text-right">Unit Volume</th>
                  <th className="px-4 py-2.5 text-right">Total Volume</th>
                  <th className="px-4 py-2.5 text-right">Selling Rate</th>
                  <th className="px-4 py-2.5 text-right">Taxable</th>
                  <th className="px-4 py-2.5 text-center">GST %</th>
                  <th className="px-4 py-2.5 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-800">
                {sale.items?.map((item, idx: number) => (
                  <tr key={idx} className="hover:bg-stone-50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-stone-900">
                      {item.itemDescription}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`p-1 rounded inline-block ${
                          item.timberType === 'CUT_TIMBER'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.timberType === 'CUT_TIMBER' ? (
                          <Box className="w-3.5 h-3.5" />
                        ) : (
                          <Cylinder className="w-3.5 h-3.5" />
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-bold font-mono">
                      {item.quantity} pcs
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-stone-600">
                      {formatVolume(item.unitVolume, item.volumeUnit || 'CFT')}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-stone-900">
                      {formatVolume(item.totalVolume, item.volumeUnit || 'CFT')}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-stone-700">
                      {formatCurrency(item.unitRate)}{' '}
                      <span className="text-[10px] text-stone-400">
                        {item.rateUnit === 'PER_CFT' ? '/ CFT' : item.rateUnit === 'PER_CBM' ? '/ m³' : '/ pc'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-medium text-stone-800">
                      {formatCurrency(item.taxableAmount)}
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-stone-600">
                      {item.gstRatePercent}%
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-emerald-800">
                      {formatCurrency(item.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Linked Payments Ledger */}
      <Card className="border-stone-300 shadow-sm bg-white overflow-hidden">
        <CardHeader className="border-b border-stone-200 bg-stone-50/80 p-4 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-emerald-800" />
            <span>Payment Installments Recorded ({payments.length})</span>
          </CardTitle>
          {sale.balanceDueAmount > 0 && paymentHref && (
            <Link href={paymentHref}>
              <Button variant="outline" size="sm" className="text-xs h-7">
                + Add Installment
              </Button>
            </Link>
          )}
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-100/70 border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-600 font-semibold">
                <tr>
                  <th className="px-4 py-2.5">Payment #</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Mode</th>
                  <th className="px-4 py-2.5">Reference / Txn ID</th>
                  <th className="px-4 py-2.5 text-right">Amount Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-800">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-stone-400">
                      No payments received for this invoice yet.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p._id} className="hover:bg-stone-50 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-stone-900">
                        {p.paymentNumber}
                      </td>
                      <td className="px-4 py-3 text-stone-600 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-stone-400" />
                          <span>{formatDate(p.paymentDate)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded bg-stone-100 font-semibold text-[10px] text-stone-700">
                          {p.paymentMode}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-stone-600 font-mono">
                        {p.referenceNumber || p.notes || '-'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-emerald-800">
                        {formatCurrency(p.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
