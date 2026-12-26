'use client';

import type { ApiCustomer, ApiSale, ApiPayment } from '@/types/api';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { CustomerModal } from '@/components/customers/CustomerModal';
import { formatCurrency, formatDate } from '@/lib/utils';
import {
  ArrowLeft,
  Users,
  Phone,
  MapPin,
  FileBadge,
  CreditCard,
  Edit2,
  Calendar,
  PlusCircle,
  FileText,
  Clock,
} from 'lucide-react';

export default function CustomerDetailPage() {
  const params = useParams();
  const customerId = params.id as string;

  const [customer, setCustomer] = useState<ApiCustomer | null>(null);
  const [sales, setSales] = useState<ApiSale[]>([]);
  const [payments, setPayments] = useState<ApiPayment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const fetchCustomerData = useCallback(async () => {
    try {
      const res = await fetch(`/api/customers/${customerId}`);
      setError(null);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to fetch customer profile.');
        setIsLoading(false);
        return;
      }

      setCustomer(data.customer);

      // Attempt to load customer's sales and payments
      const salesRes = await fetch(`/api/sales?customerId=${customerId}`);
      if (salesRes.ok) {
        const salesData = await salesRes.json();
        setSales(salesData.sales || []);
      }

      const payRes = await fetch(`/api/payments?customerId=${customerId}`);
      if (payRes.ok) {
        const payData = await payRes.json();
        setPayments(payData.payments || []);
      }
    } catch {
      setError('Network error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active && customerId) void fetchCustomerData();
    });
    return () => { active = false; };
  }, [customerId, fetchCustomerData]);

  if (isLoading) {
    return (
      <div className="p-12 text-center text-stone-400 text-sm">
        <Users className="w-8 h-8 mx-auto mb-2 animate-pulse opacity-50" />
        Loading customer statement and profile...
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="p-8 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm space-y-3">
        <p>{error || 'Customer record not found'}</p>
        <Link href="/customers">
          <Button variant="outline" size="sm">
            Back to Customers
          </Button>
        </Link>
      </div>
    );
  }

  // Calculate dynamic ledger balance
  const totalBilled = sales.reduce((acc, s) => acc + (s.grandTotalAmount || 0), 0);
  const totalPaid = payments.reduce((acc, p) => acc + (p.amount || 0), 0);
  const outstandingBalance = Math.max(0, totalBilled - totalPaid);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/customers">
            <Button variant="ghost" size="sm" className="h-9 px-2 text-stone-600">
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
                {customer.name}
              </h1>
              {customer.gstin && (
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-mono font-semibold">
                  GSTIN: {customer.gstin}
                </span>
              )}
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Customer Account Statement & Sales History
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditModalOpen(true)}
            className="text-xs"
          >
            <Edit2 className="w-3.5 h-3.5 mr-1" />
            Edit Profile
          </Button>

          <Link href={`/sales/new?customerId=${customer._id}`}>
            <Button variant="default" size="sm" className="text-xs font-semibold">
              <PlusCircle className="w-3.5 h-3.5 mr-1" />
              Create New Sale
            </Button>
          </Link>
        </div>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Total Invoiced
              </p>
              <h3 className="text-2xl font-bold text-stone-900 mt-1">
                {formatCurrency(totalBilled)}
              </h3>
              <p className="text-[11px] text-stone-400 mt-0.5">{sales.length} invoices generated</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center">
              <FileText className="w-5 h-5" />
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
                {formatCurrency(totalPaid)}
              </h3>
              <p className="text-[11px] text-stone-400 mt-0.5">{payments.length} payments recorded</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className={`border ${
            outstandingBalance > 0
              ? 'bg-amber-50/60 border-amber-300'
              : 'bg-white border-stone-200'
          }`}
        >
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider">
                Outstanding Balance Due
              </p>
              <h3
                className={`text-2xl font-black mt-1 ${
                  outstandingBalance > 0 ? 'text-red-700' : 'text-emerald-800'
                }`}
              >
                {formatCurrency(outstandingBalance)}
              </h3>
              <p className="text-[11px] text-stone-500 mt-0.5">
                {outstandingBalance === 0 ? 'Fully settled' : 'Payment pending'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-200/80 text-amber-900 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Customer Profile & Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Contact Info */}
        <Card className="border-stone-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-stone-600" />
              <span>Contact Details</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs pt-2">
            <div className="flex justify-between">
              <span className="text-stone-500">Primary Phone:</span>
              <a href={`tel:${customer.phone}`} className="font-semibold text-emerald-800 hover:underline">
                {customer.phone}
              </a>
            </div>
            {customer.secondaryPhone && (
              <div className="flex justify-between">
                <span className="text-stone-500">Secondary Phone:</span>
                <span className="font-medium text-stone-700">{customer.secondaryPhone}</span>
              </div>
            )}
            {customer.email && (
              <div className="flex justify-between">
                <span className="text-stone-500">Email:</span>
                <span className="text-stone-700">{customer.email}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Address & Tax */}
        <Card className="border-stone-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-stone-600" />
              <span>Address & Location</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-xs pt-2 text-stone-700">
            <div>{customer.address?.street || 'No street address'}</div>
            <div>
              {customer.address?.city ? `${customer.address.city}, ` : ''}
              {customer.address?.state || 'Kerala'}{' '}
              {customer.address?.pincode ? `- ${customer.address.pincode}` : ''}
            </div>
            <div className="text-[10px] text-stone-400 pt-1">
              State Code: {customer.address?.stateCode || '32'} (Kerala)
            </div>
          </CardContent>
        </Card>

        {/* Notes & Account Info */}
        <Card className="border-stone-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1.5">
              <FileBadge className="w-3.5 h-3.5 text-stone-600" />
              <span>Tax & Notes</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs pt-2">
            {customer.gstin && (
              <div className="flex justify-between">
                <span className="text-stone-500">GSTIN:</span>
                <span className="font-mono font-bold text-stone-900">{customer.gstin}</span>
              </div>
            )}
            {customer.pan && (
              <div className="flex justify-between">
                <span className="text-stone-500">PAN:</span>
                <span className="font-mono text-stone-800">{customer.pan}</span>
              </div>
            )}
            <div className="pt-1 text-stone-600 italic">
              {customer.notes || 'No customer notes recorded.'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Account Statement / Invoices Ledger */}
      <Card className="border-stone-300 shadow-sm bg-white overflow-hidden">
        <CardHeader className="border-b border-stone-200 bg-stone-50/80 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-800" />
              <CardTitle className="text-sm font-bold text-stone-900">
                Invoices & Sales History
              </CardTitle>
            </div>
            <span className="text-xs text-stone-500 font-mono">
              {sales.length} invoices
            </span>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-100/70 border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-600 font-semibold">
                <tr>
                  <th className="px-4 py-2.5">Invoice #</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5 text-right">Taxable Subtotal</th>
                  <th className="px-4 py-2.5 text-right">Tax Amount</th>
                  <th className="px-4 py-2.5 text-right">Grand Total</th>
                  <th className="px-4 py-2.5 text-right">Paid</th>
                  <th className="px-4 py-2.5 text-right">Balance Due</th>
                  <th className="px-4 py-2.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-800">
                {sales.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-stone-400">
                      No invoices recorded for this customer yet.
                    </td>
                  </tr>
                ) : (
                  sales.map((sale) => (
                    <tr key={sale._id} className="hover:bg-stone-50 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-stone-900">
                        <Link
                          href={`/sales/${sale._id}`}
                          className="text-emerald-800 hover:underline"
                        >
                          {sale.invoiceNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-stone-600 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-stone-400" />
                          <span>{formatDate(sale.saleDate)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-stone-700">
                        {formatCurrency(sale.subtotalTaxableAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-stone-700">
                        {formatCurrency(sale.totalTaxAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-stone-900">
                        {formatCurrency(sale.grandTotalAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-emerald-700 font-semibold">
                        {formatCurrency(sale.paidAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-red-700 font-bold">
                        {formatCurrency(sale.balanceDueAmount)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            sale.paymentStatus === 'PAID'
                              ? 'bg-emerald-100 text-emerald-800'
                              : sale.paymentStatus === 'PARTIALLY_PAID'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {sale.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Customer Modal */}
      {isEditModalOpen && (
        <CustomerModal
          customer={customer}
          isOpen={true}
          onClose={() => setIsEditModalOpen(false)}
          onSuccess={() => {
            setIsEditModalOpen(false);
            fetchCustomerData();
          }}
        />
      )}
    </div>
  );
}
