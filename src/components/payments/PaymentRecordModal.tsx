'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PaymentMode } from '@/types';
import { CreditCard, X, AlertCircle } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { idempotentPost } from '@/lib/client/idempotentPost';

interface PaymentRecordModalProps {
  customer: {
    _id: string;
    name: string;
    phone: string;
    outstandingDue?: number;
  };
  saleId?: string;
  invoiceNumber?: string;
  invoiceDueAmount?: number;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function PaymentRecordModal({
  customer,
  saleId,
  invoiceNumber,
  invoiceDueAmount,
  isOpen,
  onClose,
  onSuccess,
}: PaymentRecordModalProps) {
  const defaultAmount = invoiceDueAmount !== undefined ? invoiceDueAmount.toString() : '';

  const [amount, setAmount] = useState<string>(defaultAmount);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const amountNum = parseFloat(amount);
    if (!saleId) {
      setError('Select an invoice before recording a payment.');
      return;
    }
    if (!amountNum || amountNum <= 0) {
      setError('Please enter a valid payment amount greater than ₹0.');
      return;
    }

    setIsLoading(true);

    try {
      const { response: res, complete } = await idempotentPost('/api/payments', {
          customerId: customer._id,
          saleId,
          amount: amountNum,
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

      onSuccess();
      onClose();
    } catch {
      setError('Network error occurred.');
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-stone-300 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-stone-200 bg-stone-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-800 text-amber-100 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900">Record Customer Payment</h3>
              <p className="text-xs text-stone-500">
                {customer.name} ({customer.phone})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-stone-400 hover:text-stone-700 p-1.5 rounded-lg hover:bg-stone-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Context Strip */}
          <div className="p-3 bg-stone-100 rounded-xl border border-stone-200 flex items-center justify-between text-xs">
            <div>
              <span className="text-stone-500 block">
                {invoiceNumber ? `Target Invoice: ${invoiceNumber}` : 'Invoice required'}
              </span>
              <span className="font-semibold text-stone-800">
                {invoiceDueAmount !== undefined
                  ? `Invoice Balance: ${formatCurrency(invoiceDueAmount)}`
                  : customer.outstandingDue !== undefined
                  ? `Total Net Due: ${formatCurrency(customer.outstandingDue)}`
                  : 'On Account'}
              </span>
            </div>
          </div>

          {/* Amount input */}
          <Input
            label="Payment Amount Received (₹)"
            type="number"
            step="any"
            min="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="font-mono text-base font-bold text-emerald-800"
            required
          />

          {/* Mode & Ref */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Payment Mode
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="w-full h-10 rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-800 focus:border-emerald-700 focus:outline-none"
              >
                <option value="CASH">Cash (പണം)</option>
                <option value="UPI_GPAY_PHONEPE">UPI / GPay / PhonePe</option>
                <option value="BANK_TRANSFER">Bank NEFT / RTGS</option>
                <option value="CHEQUE">Cheque</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <Input
              label="Transaction Ref # / Cheque #"
              type="text"
              placeholder="e.g. UTR / UPI Ref"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              className="h-10 text-xs"
            />
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-stone-700 block">
              Receipt Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Part payment for site wood delivery"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white p-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-200">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="default"
              isLoading={isLoading}
              className="text-xs font-semibold"
            >
              Confirm & Save Payment
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
