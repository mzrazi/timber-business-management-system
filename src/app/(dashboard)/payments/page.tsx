'use client';

import type { ApiPayment, ApiDues, ApiCustomer } from '@/types/api';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PaymentRecordModal } from '@/components/payments/PaymentRecordModal';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  CreditCard,
  PlusCircle,
  Search,
  Calendar,
  Phone,
  Clock,
  CheckCircle2,
  Users,
  } from 'lucide-react';

export default function PaymentsPage() {
  const [activeTab, setActiveTab] = useState<'DUES' | 'HISTORY'>('DUES');
  const [duesData, setDuesData] = useState<{
    duesList: ApiDues[];
    totalReceivables: number;
    debtorCustomersCount: number;
  }>({ duesList: [], totalReceivables: 0, debtorCustomersCount: 0 });

  const [payments, setPayments] = useState<ApiPayment[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedCustomerForPayment, setSelectedCustomerForPayment] = useState<Pick<ApiCustomer, '_id' | 'name' | 'phone' | 'outstandingDue'> | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [duesRes, payRes] = await Promise.all([
        fetch('/api/payments/dues'),
        fetch('/api/payments'),
      ]);
      setError(null);

      if (duesRes.ok) {
        const d = await duesRes.json();
        setDuesData(d);
      }

      if (payRes.ok) {
        const p = await payRes.json();
        setPayments(p.payments || []);
      }
    } catch {
      setError('Network error occurred while fetching payment records.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void fetchData();
    });
    return () => { active = false; };
  }, [fetchData]);

  // Filter dues
  const filteredDues = duesData.duesList.filter((item) => {
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchName = item.customer?.name?.toLowerCase().includes(q);
      const matchPhone = item.customer?.phone?.includes(q);
      if (!matchName && !matchPhone) return false;
    }
    return true;
  });

  // Filter payments history
  const filteredPayments = payments.filter((p) => {
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchNum = p.paymentNumber?.toLowerCase().includes(q);
      const matchName = p.customerId?.name?.toLowerCase().includes(q);
      const matchInv = p.invoiceNumber?.toLowerCase().includes(q);
      const matchRef = p.referenceNumber?.toLowerCase().includes(q);
      if (!matchNum && !matchName && !matchInv && !matchRef) return false;
    }
    return true;
  });

  const totalPaymentsAmount = payments.reduce((acc, p) => acc + (p.amount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
            Payments & Outstanding Dues
          </h1>
          <p className="text-sm text-stone-600">
            Track customer receivables, multi-stage installments, and payment receipt logs
          </p>
        </div>

        <Link href="/payments/record">
          <Button variant="default" className="h-10 text-xs font-semibold shadow-sm">
            <PlusCircle className="w-4 h-4 mr-1.5" />
            Record Payment
          </Button>
        </Link>
      </div>

      {/* Metrics Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-amber-300 bg-amber-50/50">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider">
                Total Outstanding Receivables
              </p>
              <h3 className="text-2xl font-black text-red-700 mt-1">
                {formatCurrency(duesData.totalReceivables)}
              </h3>
              <p className="text-[10px] text-amber-900 mt-0.5">
                {duesData.debtorCustomersCount} customers have pending balances
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-200/80 text-amber-900 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Total Payments Received
              </p>
              <h3 className="text-2xl font-bold text-emerald-800 mt-1">
                {formatCurrency(totalPaymentsAmount)}
              </h3>
              <p className="text-[10px] text-stone-400 mt-0.5">{payments.length} payment receipts</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Pending Balance Accounts
              </p>
              <h3 className="text-2xl font-bold text-stone-900 mt-1">
                {duesData.debtorCustomersCount} clients
              </h3>
              <p className="text-[10px] text-stone-400 mt-0.5">Requiring settlement</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-800 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tab Switcher & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="flex bg-stone-200 p-1 rounded-xl w-full sm:w-auto border border-stone-300">
          <button
            type="button"
            onClick={() => setActiveTab('DUES')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'DUES'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Outstanding Dues ({duesData.duesList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('HISTORY')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'HISTORY'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Payments Received History ({payments.length})</span>
          </button>
        </div>

        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder={
              activeTab === 'DUES'
                ? 'Search customer name or phone...'
                : 'Search payment #, customer, invoice...'
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-10 pl-9 pr-4 rounded-lg border border-stone-300 bg-white text-xs text-stone-900 focus:border-emerald-700 focus:outline-none placeholder:text-stone-400"
          />
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
        </div>
      </div>

      {/* Main Table Content */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-stone-400 text-sm">
            <CreditCard className="w-8 h-8 mx-auto mb-2 animate-pulse opacity-50" />
            Loading payments and dues records...
          </div>
        ) : error ? (
          <div className="p-8 text-center bg-red-50 border-red-200 text-red-700 text-sm">
            {error}
            <div className="mt-3">
              <Button variant="outline" size="sm" onClick={fetchData}>
                Retry
              </Button>
            </div>
          </div>
        ) : activeTab === 'DUES' ? (
          /* Outstanding Dues Table */
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-100/80 border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-600 font-semibold">
                <tr>
                  <th className="px-4 py-3">Customer / Business</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3 text-right">Total Invoiced</th>
                  <th className="px-4 py-3 text-right">Total Paid</th>
                  <th className="px-4 py-3 text-right">Outstanding Balance</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-800">
                {filteredDues.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-stone-400 text-sm">
                      <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-600 opacity-60" />
                      No customers have outstanding balance dues. All accounts are settled.
                    </td>
                  </tr>
                ) : (
                  filteredDues.map((item) => (
                    <tr key={item.customer._id} className="hover:bg-stone-50/80 transition-colors">
                      {/* Customer Name */}
                      <td className="px-4 py-3">
                        <Link
                          href={`/customers/${item.customer._id}`}
                          className="font-bold text-stone-900 hover:text-emerald-800 hover:underline block"
                        >
                          {item.customer.name}
                        </Link>
                        {item.customer.gstin && (
                          <span className="text-[10px] text-stone-400 font-mono">
                            GSTIN: {item.customer.gstin}
                          </span>
                        )}
                      </td>

                      {/* Contact */}
                      <td className="px-4 py-3 text-xs text-stone-700">
                        <div className="flex items-center gap-1 font-mono">
                          <Phone className="w-3 h-3 text-stone-400 shrink-0" />
                          <a
                            href={`tel:${item.customer.phone}`}
                            className="hover:text-emerald-800 hover:underline font-semibold"
                          >
                            {item.customer.phone}
                          </a>
                        </div>
                      </td>

                      {/* Total Billed */}
                      <td className="px-4 py-3 text-right font-mono text-xs text-stone-700">
                        {formatCurrency(item.totalBilled)}
                      </td>

                      {/* Total Paid */}
                      <td className="px-4 py-3 text-right font-mono text-xs text-emerald-700 font-semibold">
                        {formatCurrency(item.totalPaid)}
                      </td>

                      {/* Outstanding Balance */}
                      <td className="px-4 py-3 text-right font-mono font-black text-sm text-red-700">
                        {formatCurrency(item.outstandingDue)}
                      </td>

                      {/* Action */}
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() =>
                            setSelectedCustomerForPayment({
                              _id: item.customer._id,
                              name: item.customer.name,
                              phone: item.customer.phone,
                              outstandingDue: item.outstandingDue,
                            })
                          }
                          className="h-8 px-3 text-xs font-semibold"
                        >
                          <CreditCard className="w-3.5 h-3.5 mr-1" />
                          Record Payment
                        </Button>

                        <Link href={`/customers/${item.customer._id}`}>
                          <Button variant="outline" size="sm" className="h-8 px-2 text-xs">
                            View Ledger
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* Payments Received History Table */
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-100/80 border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-600 font-semibold">
                <tr>
                  <th className="px-4 py-3">Receipt #</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Target Invoice</th>
                  <th className="px-4 py-3">Reference / Txn ID</th>
                  <th className="px-4 py-3 text-right">Amount Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-800">
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-stone-400 text-sm">
                      <CreditCard className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      No payment receipts found matching your search.
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((payment) => (
                    <tr key={payment._id} className="hover:bg-stone-50/80 transition-colors">
                      {/* Receipt # */}
                      <td className="px-4 py-3 font-mono font-bold text-xs text-stone-900">
                        {payment.paymentNumber}
                      </td>

                      {/* Date */}
                      <td className="px-4 py-3 text-xs text-stone-600 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-stone-400" />
                          <span>{formatDate(payment.paymentDate)}</span>
                        </div>
                      </td>

                      {/* Customer */}
                      <td className="px-4 py-3">
                        <Link
                          href={`/customers/${payment.customerId?._id || payment.customerId}`}
                          className="font-bold text-stone-900 text-xs hover:text-emerald-800 hover:underline block"
                        >
                          {payment.customerId?.name || 'Customer'}
                        </Link>
                        <span className="text-[10px] text-stone-400 font-mono">
                          {payment.customerId?.phone || ''}
                        </span>
                      </td>

                      {/* Mode */}
                      <td className="px-4 py-3 text-xs">
                        <span className="px-2 py-0.5 rounded bg-stone-100 font-semibold text-[10px] text-stone-700">
                          {payment.paymentMode}
                        </span>
                      </td>

                      {/* Target Invoice */}
                      <td className="px-4 py-3 text-xs font-mono">
                        {payment.invoiceNumber ? (
                          <Link
                            href={`/sales/${payment.saleId}`}
                            className="text-emerald-800 hover:underline font-semibold"
                          >
                            {payment.invoiceNumber}
                          </Link>
                        ) : (
                          <span className="text-stone-400 italic">On-Account</span>
                        )}
                      </td>

                      {/* Ref */}
                      <td className="px-4 py-3 text-xs text-stone-600 font-mono">
                        {payment.referenceNumber || payment.notes || '-'}
                      </td>

                      {/* Amount */}
                      <td className="px-4 py-3 text-right font-mono font-black text-xs text-emerald-800">
                        {formatCurrency(payment.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment Record Modal */}
      {selectedCustomerForPayment && (
        <PaymentRecordModal
          customer={selectedCustomerForPayment}
          isOpen={true}
          onClose={() => setSelectedCustomerForPayment(null)}
          onSuccess={() => {
            setSelectedCustomerForPayment(null);
            fetchData();
          }}
        />
      )}
    </div>
  );
}
