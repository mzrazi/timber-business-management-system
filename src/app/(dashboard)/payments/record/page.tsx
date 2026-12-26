'use client';

import type { ApiCustomer, ApiSale } from '@/types/api';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { PaymentMode } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { idempotentPost } from '@/lib/client/idempotentPost';
import {
  ArrowLeft,
    CheckCircle,
  AlertCircle,
  } from 'lucide-react';

function RecordPaymentForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedCustomerId = searchParams.get('customerId') || '';
  const preselectedSaleId = searchParams.get('saleId') || '';

  const [customers, setCustomers] = useState<ApiCustomer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(preselectedCustomerId);
  const [customerSales, setCustomerSales] = useState<ApiSale[]>([]);
  const [selectedSaleId, setSelectedSaleId] = useState<string>(preselectedSaleId);

  const [amount, setAmount] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load customers
  useEffect(() => {
    async function loadCustomers() {
      try {
        const res = await fetch('/api/customers');
        if (res.ok) {
          const data = await res.json();
          setCustomers(data.customers || []);
          if (preselectedCustomerId) {
            setSelectedCustomerId(preselectedCustomerId);
          }
        }
      } catch {
        setError('Failed to load customers.');
      }
    }
    loadCustomers();
  }, [preselectedCustomerId]);

  // Load unpaid sales for selected customer
  useEffect(() => {
    const controller = new AbortController();
    async function loadCustomerSales() {
      if (!selectedCustomerId) {
        setCustomerSales([]);
        return;
      }
      try {
        const res = await fetch(`/api/sales?customerId=${selectedCustomerId}`, { signal: controller.signal });
        if (res.ok) {
          const data = await res.json();
          const unpaid = ((data.sales || []) as ApiSale[]).filter((s) => s.paymentStatus !== 'PAID');
          setCustomerSales(unpaid);

          const targetSale = unpaid.find((s) => s._id === preselectedSaleId);
          if (targetSale) {
            setSelectedSaleId(targetSale._id);
            setAmount(targetSale.balanceDueAmount.toString());
          }
        }
      } catch {
        if (!controller.signal.aborted) setError('Failed to load customer sales.');
      }
    }
    loadCustomerSales();
    return () => controller.abort();
  }, [selectedCustomerId, preselectedSaleId]);

  // When selectedSaleId changes, update default amount
  const handleSaleSelect = (saleId: string) => {
    setSelectedSaleId(saleId);
    if (saleId) {
      const targetSale = customerSales.find((s) => s._id === saleId);
      if (targetSale) {
        setAmount(targetSale.balanceDueAmount.toString());
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedCustomerId) {
      setError('Please select a customer.');
      return;
    }

    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0) {
      setError('Please enter a valid payment amount greater than ₹0.');
      return;
    }

    setIsLoading(true);

    try {
      const { response: res, complete } = await idempotentPost('/api/payments', {
          customerId: selectedCustomerId,
          saleId: selectedSaleId || undefined,
          amount: amountNum,
          paymentDate,
          paymentMode,
          referenceNumber: referenceNumber.trim() || undefined,
          notes: notes.trim() || undefined,
      }, 'payment');

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (res.status >= 400 && res.status < 500 && res.status !== 409) complete();
        setError(data.error || 'Failed to record payment.');
        setIsLoading(false);
        return;
      }
      complete();

      router.push('/payments');
    } catch {
      setError('Network or server error occurred.');
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/payments">
            <Button variant="ghost" size="sm" className="h-9 px-2 text-stone-600">
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
              Record Customer Payment
            </h1>
            <p className="text-xs text-stone-500">
              Receive subsequent installments, settle outstanding dues, and log payment receipts
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <Card className="border-stone-300 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50">
            <CardTitle className="text-sm font-bold text-stone-900">
              Payment Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            {/* Customer Selector */}
            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1.5">
                Select Customer <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedCustomerId}
                onChange={(e) => {
                  setSelectedCustomerId(e.target.value);
                  setSelectedSaleId('');
                  setCustomerSales([]);
                  setAmount('');
                }}
                className="w-full h-11 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 font-medium focus:border-emerald-700 focus:outline-none"
                required
              >
                <option value="">-- Choose customer --</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>

            {/* Target Invoice Selector */}
            {selectedCustomerId && (
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1.5">
                  Allocate Payment to Invoice <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedSaleId}
                  onChange={(e) => handleSaleSelect(e.target.value)}
                  required
                  className="w-full h-11 rounded-lg border border-stone-300 bg-white px-3 text-xs font-medium text-stone-900 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="">-- General On-Account Payment (No specific invoice) --</option>
                  {customerSales.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.invoiceNumber} • Grand Total: {formatCurrency(s.grandTotalAmount)} • Due: {formatCurrency(s.balanceDueAmount)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Amount */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <Input
                label="Amount Received (₹)"
                type="number"
                step="any"
                min="1"
                placeholder="e.g. 25000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="font-mono text-base font-bold text-emerald-800"
                required
              />

              <Input
                label="Payment Date"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                required
              />
            </div>

            {/* Payment Mode & Ref */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1.5">
                  Payment Mode
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                  className="w-full h-11 rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-900 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="CASH">Cash (പണം)</option>
                  <option value="UPI_GPAY_PHONEPE">UPI / GPay / PhonePe</option>
                  <option value="BANK_TRANSFER">Bank NEFT / RTGS</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <Input
                label="Txn Reference # / Cheque #"
                type="text"
                placeholder="e.g. UPI Ref / Cheque No"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
              />
            </div>

            {/* Notes */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-stone-700 block">
                Receipt Notes
              </label>
              <textarea
                rows={2}
                placeholder="e.g. Received part payment at timber yard"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white p-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </CardContent>
        </Card>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link href="/payments">
            <Button type="button" variant="outline" disabled={isLoading}>
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            variant="default"
            isLoading={isLoading}
            className="h-11 px-6 font-semibold"
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            Record Payment Receipt
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function RecordPaymentPage() {
  return (
    <Suspense fallback={
      <div className="p-12 text-center text-stone-400 text-sm">
        Loading payment recording form...
      </div>
    }>
      <RecordPaymentForm />
    </Suspense>
  );
}
