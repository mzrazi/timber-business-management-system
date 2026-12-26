'use client';

import type { ApiCustomer, ApiInventory } from '@/types/api';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { CustomerModal } from '@/components/customers/CustomerModal';
import { calculateLineGst, calculateInvoiceTotals } from '@/lib/calculations/gst';
import { convertVolume } from '@/lib/calculations/volumeUnits';
import { idempotentPost } from '@/lib/client/idempotentPost';
import { formatCurrency, formatVolume } from '@/lib/utils';
import { TaxType, PaymentMode } from '@/types';
import {
  ArrowLeft,
  PlusCircle,
  Trash2,
  AlertCircle,
  UserPlus,
  Box,
  Cylinder,
  CheckCircle,
  } from 'lucide-react';

interface LineItemState {
  itemId: string;
  quantity: number;
  unitRate: string;
  gstRatePercent: number;
}

function NewSaleForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedCustomerId = searchParams.get('customerId') || '';

  const [customers, setCustomers] = useState<ApiCustomer[]>([]);
  const [inventoryItems, setInventoryItems] = useState<ApiInventory[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(preselectedCustomerId);
  const [taxType, setTaxType] = useState<TaxType>('INTRA_STATE');
  const [items, setItems] = useState<LineItemState[]>([
    { itemId: '', quantity: 1, unitRate: '', gstRatePercent: 18 },
  ]);

  const [initialPaymentAmount, setInitialPaymentAmount] = useState<string>('0');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('CASH');
  const [paymentReference, setPaymentReference] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load Customers and Active Inventory
  useEffect(() => {
    async function loadData() {
      try {
        const [custRes, invRes] = await Promise.all([
          fetch('/api/customers'),
          fetch('/api/inventory'),
        ]);

        if (custRes.ok) {
          const custData = await custRes.json();
          setCustomers(custData.customers || []);
          if (preselectedCustomerId && !selectedCustomerId) {
            setSelectedCustomerId(preselectedCustomerId);
          }
        }

        if (invRes.ok) {
          const invData = await invRes.json();
          setInventoryItems(invData.items || []);
        }
      } catch {
        setError('Failed to load sales form data.');
      }
    }
    loadData();
  }, [preselectedCustomerId, selectedCustomerId]);

  // Handle item selection in line row
  const handleItemSelect = (index: number, itemId: string) => {
    const inv = inventoryItems.find((i) => i._id === itemId);
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      itemId,
      unitRate: inv ? String(inv.defaultSellingRate) : '',
      quantity: 1,
    };
    setItems(updated);
  };

  const handleItemChange = (index: number, field: keyof LineItemState, value: string | number) => {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  };

  const addItemRow = () => {
    setItems([...items, { itemId: '', quantity: 1, unitRate: '', gstRatePercent: 18 }]);
  };

  const removeItemRow = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  // Detailed Calculation Engine for Line Items & Totals
  const calculatedData = useMemo(() => {
    const lines = items.map((line) => {
      const inv = inventoryItems.find((i) => i._id === line.itemId);
      if (!inv || !line.itemId) {
        return {
          inv: null,
          unitVolume: 0,
          totalVolume: 0,
          taxableAmount: 0,
          gstRatePercent: line.gstRatePercent,
          totalTaxAmount: 0,
          totalAmount: 0,
          isInsufficient: false,
        };
      }

      const isInsufficient = inv.quantity < line.quantity;

      const totalVolume = Number((inv.unitVolume * line.quantity).toFixed(3));

      let taxableAmount = 0;
      if (inv.rateUnit === 'PER_CFT') {
        taxableAmount = Number((convertVolume(totalVolume, inv.volumeUnit || 'CFT', 'CFT') * Number(line.unitRate)).toFixed(2));
      } else if (inv.rateUnit === 'PER_PIECE') {
        taxableAmount = Number((line.quantity * Number(line.unitRate)).toFixed(2));
      } else if (inv.rateUnit === 'PER_CBM') {
        taxableAmount = Number((convertVolume(totalVolume, inv.volumeUnit || 'CFT', 'CBM') * Number(line.unitRate)).toFixed(2));
      }

      const lineGst = calculateLineGst({
        taxableAmount,
        gstRatePercent: line.gstRatePercent,
        taxType,
      });

      return {
        inv,
        unitVolume: inv.unitVolume,
        totalVolume,
        taxableAmount,
        gstRatePercent: lineGst.gstRatePercent,
        totalTaxAmount: lineGst.totalTaxAmount,
        totalAmount: lineGst.lineTotalAmount,
        isInsufficient,
      };
    });

    const validLinesForTotals = lines
      .filter((l) => l.inv !== null)
      .map((l) => ({
        taxableAmount: l.taxableAmount,
        gstRatePercent: l.gstRatePercent,
      }));
    const insufficientLine = lines.find(line => line.isInsufficient && line.inv);
    const hasStockError = Boolean(insufficientLine);
    const stockErrorMessage = insufficientLine?.inv
      ? `Insufficient stock for ${insufficientLine.inv.woodType} (${insufficientLine.inv.itemCode}). Available: ${insufficientLine.inv.quantity}`
      : '';

    const paidNum = parseFloat(initialPaymentAmount) || 0;
    const totals = calculateInvoiceTotals({
      items: validLinesForTotals,
      taxType,
      paidAmount: paidNum,
    });

    return {
      lines,
      totals,
      hasStockError,
      stockErrorMessage,
    };
  }, [items, inventoryItems, taxType, initialPaymentAmount]);

  const handleFullPaymentShortcut = () => {
    setInitialPaymentAmount(calculatedData.totals.grandTotalAmount.toString());
  };

  const handlePayLaterShortcut = () => {
    setInitialPaymentAmount('0');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedCustomerId) {
      setError('Please select or register a customer for this sale.');
      return;
    }

    const validItems = items.filter((i) => !!i.itemId && i.quantity > 0 && Number(i.unitRate) > 0);
    if (validItems.length === 0) {
      setError('Please add at least one valid timber item with quantity and selling rate.');
      return;
    }

    if (calculatedData.hasStockError) {
      setError(calculatedData.stockErrorMessage);
      return;
    }

    setIsLoading(true);

    const payload = {
      customerId: selectedCustomerId,
      taxType,
      items: validItems.map((i) => ({
        itemId: i.itemId,
        quantity: i.quantity,
        unitRate: Number(i.unitRate),
        gstRatePercent: i.gstRatePercent,
      })),
      initialPaymentAmount: parseFloat(initialPaymentAmount) || 0,
      paymentMode,
      paymentReference: paymentReference.trim() || undefined,
      notes: notes.trim() || undefined,
    };

    try {
      const { response: res, complete } = await idempotentPost('/api/sales', payload, 'sale');

      const data = await res.json();

      if (!res.ok || !data.success) {
        if (res.status >= 400 && res.status < 500 && res.status !== 409) complete();
        setError(data.error || 'Failed to complete sale.');
        setIsLoading(false);
        return;
      }
      complete();

      // Redirect to the created sale details & invoice
      router.push(`/sales/${data.sale._id}`);
    } catch {
      setError('Network or server error occurred.');
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/sales">
            <Button variant="ghost" size="sm" className="h-9 px-2 text-stone-600">
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
              Create New Sale & Invoice
            </h1>
            <p className="text-xs text-stone-500">
              Select customer, add cut timber or raw logs, compute GST, and record initial checkout payment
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

        {/* 1. Customer & Tax Region */}
        <Card className="border-stone-300 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50">
            <CardTitle className="text-sm font-bold text-stone-900">
              1. Customer & Tax Region
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
              {/* Customer Selector */}
              <div className="sm:col-span-8">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-stone-700">
                    Select Customer <span className="text-red-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsCustomerModalOpen(true)}
                    className="text-xs text-emerald-800 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    + New Customer
                  </button>
                </div>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full h-11 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 font-medium focus:border-emerald-700 focus:outline-none"
                  required
                >
                  <option value="">-- Choose registered customer --</option>
                  {customers.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} ({c.phone}) {c.gstin ? `[GSTIN: ${c.gstin}]` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Tax Type */}
              <div className="sm:col-span-4">
                <label className="text-xs font-semibold text-stone-700 block mb-1.5">
                  GST Tax Type
                </label>
                <div className="grid grid-cols-2 gap-1 bg-stone-100 p-1 rounded-lg border border-stone-300">
                  <button
                    type="button"
                    onClick={() => setTaxType('INTRA_STATE')}
                    className={`text-xs font-semibold py-2 rounded cursor-pointer transition-colors ${
                      taxType === 'INTRA_STATE'
                        ? 'bg-emerald-800 text-white shadow-xs'
                        : 'text-stone-700 hover:text-stone-900'
                    }`}
                  >
                    <div>Intra-State</div>
                    <div className="text-[9px] font-normal opacity-80">CGST + SGST (Kerala)</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTaxType('INTER_STATE')}
                    className={`text-xs font-semibold py-2 rounded cursor-pointer transition-colors ${
                      taxType === 'INTER_STATE'
                        ? 'bg-emerald-800 text-white shadow-xs'
                        : 'text-stone-700 hover:text-stone-900'
                    }`}
                  >
                    <div>Inter-State</div>
                    <div className="text-[9px] font-normal opacity-80">IGST (Outside)</div>
                  </button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Timber Items Selector */}
        <Card className="border-stone-300 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-bold text-stone-900">
              2. Timber Items & Quantities
            </CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addItemRow}
              className="text-xs h-8"
            >
              <PlusCircle className="w-3.5 h-3.5 mr-1" />
              Add Another Item
            </Button>
          </CardHeader>

          <CardContent className="p-5 space-y-4">
            {items.map((line, index) => {
              const calc = calculatedData.lines[index];
              const inv = calc?.inv;

              return (
                <div
                  key={index}
                  className={`p-4 rounded-xl border transition-colors space-y-3 ${
                    calc?.isInsufficient
                      ? 'border-red-300 bg-red-50/30'
                      : 'border-stone-200 bg-stone-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-600 uppercase">
                      Item #{index + 1}
                    </span>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItemRow(index)}
                        className="text-red-600 hover:text-red-800 text-xs p-1 rounded hover:bg-red-50 cursor-pointer flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    {/* Item Picker */}
                    <div className="sm:col-span-5">
                      <label className="text-xs font-semibold text-stone-700 block mb-1">
                        Timber Stock Item <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={line.itemId}
                        onChange={(e) => handleItemSelect(index, e.target.value)}
                        className="w-full h-10 rounded-lg border border-stone-300 bg-white px-2.5 text-xs font-medium text-stone-900 focus:border-emerald-700 focus:outline-none"
                        required
                      >
                        <option value="">-- Choose wood stock item --</option>
                        {inventoryItems.map((invItem) => (
                          <option key={invItem._id} value={invItem._id}>
                            {invItem.woodType} • {invItem.itemCode} (Stock: {invItem.quantity} pcs)
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Quantity */}
                    <div className="sm:col-span-2">
                      <Input
                        label="Quantity (pcs)"
                        type="number"
                        min="1"
                        step="1"
                        value={line.quantity}
                        onChange={(e) =>
                          handleItemChange(index, 'quantity', parseInt(e.target.value, 10) || 1)
                        }
                        className="h-10 text-xs"
                        required
                      />
                    </div>

                    {/* Rate */}
                    <div className="sm:col-span-3">
                      <Input
                        label={`Rate (₹ ${inv?.rateUnit === 'PER_CFT' ? '/ CFT' : inv?.rateUnit === 'PER_PIECE' ? '/ pc' : inv?.rateUnit === 'PER_CBM' ? '/ m³' : '/ unit'})`}
                        type="number"
                        step="any"
                        min="0"
                        value={line.unitRate}
                        onChange={(e) =>
                          handleItemChange(index, 'unitRate', e.target.value)
                        }
                        className="h-10 text-xs"
                        required
                      />
                    </div>

                    {/* GST % */}
                    <div className="sm:col-span-2">
                      <Input
                        label="GST %"
                        type="number"
                        step="1"
                        min="0"
                        value={line.gstRatePercent}
                        onChange={(e) =>
                          handleItemChange(index, 'gstRatePercent', parseFloat(e.target.value) || 0)
                        }
                        className="h-10 text-xs"
                      />
                    </div>
                  </div>

                  {/* Line Calculation Info & Warnings */}
                  {inv && (
                    <div className="pt-2 border-t border-stone-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 text-stone-600">
                        {inv.timberType === 'CUT_TIMBER' ? (
                          <Box className="w-3.5 h-3.5 text-emerald-800" />
                        ) : (
                          <Cylinder className="w-3.5 h-3.5 text-amber-800" />
                        )}
                        <span className="font-mono">
                          {formatVolume(calc.totalVolume, inv.volumeUnit || 'CFT')} ({calc.unitVolume.toFixed(3)} {inv.volumeUnit || 'CFT'}/pc)
                        </span>
                        <span>•</span>
                        <span className={calc.isInsufficient ? 'text-red-700 font-bold' : 'text-stone-500'}>
                          Available in Yard: {inv.quantity} pcs
                        </span>
                      </div>

                      <div className="font-mono font-semibold text-stone-900">
                        Taxable: {formatCurrency(calc.taxableAmount)} + Tax: {formatCurrency(calc.totalTaxAmount)} ={' '}
                        <span className="text-emerald-800 font-bold">{formatCurrency(calc.totalAmount)}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* 3. Invoice Summary & Payment */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Notes & Payment Method */}
          <div className="lg:col-span-6 space-y-4">
            <Card className="border-stone-300 shadow-sm bg-white">
              <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50">
                <CardTitle className="text-sm font-bold text-stone-900">
                  Payment Collection & Terms
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                {/* Initial Payment input */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-stone-700">
                      Amount Paid at Checkout (₹)
                    </label>
                    <div className="space-x-1">
                      <button
                        type="button"
                        onClick={handleFullPaymentShortcut}
                        className="text-[11px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold cursor-pointer hover:bg-emerald-200"
                      >
                        Full Payment
                      </button>
                      <button
                        type="button"
                        onClick={handlePayLaterShortcut}
                        className="text-[11px] px-2 py-0.5 rounded bg-stone-200 text-stone-700 font-semibold cursor-pointer hover:bg-stone-300"
                      >
                        Pay Later (₹0)
                      </button>
                    </div>
                  </div>
                  <Input
                    type="number"
                    step="any"
                    min="0"
                    value={initialPaymentAmount}
                    onChange={(e) => setInitialPaymentAmount(e.target.value)}
                    className="font-mono text-base font-bold text-emerald-800"
                  />
                </div>

                {/* Payment Mode */}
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
                    label="Txn ID / Ref (Optional)"
                    type="text"
                    placeholder="e.g. UPI Ref # / Cheque #"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    className="h-10 text-xs"
                  />
                </div>

                {/* Sale Notes */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700 block">
                    Invoice Notes / Site Reference
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Delivery to Site at Aluva, loaded in vehicle KL-07-..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white p-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none"
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Invoice Totals Box */}
          <div className="lg:col-span-6">
            <Card className="border-stone-800 bg-gradient-to-br from-stone-900 to-stone-800 text-white shadow-md">
              <CardHeader className="pb-3 border-b border-stone-700">
                <CardTitle className="text-sm font-bold text-amber-200 uppercase tracking-wider">
                  Invoice Financial Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-3 text-sm">
                <div className="flex justify-between text-stone-300">
                  <span>Taxable Subtotal:</span>
                  <span className="font-mono">{formatCurrency(calculatedData.totals.subtotalTaxableAmount)}</span>
                </div>

                {taxType === 'INTRA_STATE' ? (
                  <>
                    <div className="flex justify-between text-stone-300">
                      <span>CGST:</span>
                      <span className="font-mono">{formatCurrency(calculatedData.totals.totalCgstAmount)}</span>
                    </div>
                    <div className="flex justify-between text-stone-300">
                      <span>SGST:</span>
                      <span className="font-mono">{formatCurrency(calculatedData.totals.totalSgstAmount)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-stone-300">
                    <span>IGST:</span>
                    <span className="font-mono">{formatCurrency(calculatedData.totals.totalIgstAmount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-stone-400 text-xs">
                  <span>Round-off Delta:</span>
                  <span className="font-mono">
                    {calculatedData.totals.roundOffAmount >= 0 ? '+' : ''}
                    {calculatedData.totals.roundOffAmount.toFixed(2)}
                  </span>
                </div>

                <div className="border-t border-stone-700 pt-3 flex justify-between items-baseline">
                  <span className="text-base font-bold text-white">Grand Total:</span>
                  <span className="text-2xl font-black text-amber-100 font-mono">
                    {formatCurrency(calculatedData.totals.grandTotalAmount)}
                  </span>
                </div>

                <div className="border-t border-stone-700/80 pt-3 space-y-1.5">
                  <div className="flex justify-between text-xs text-emerald-400">
                    <span>Amount Paid:</span>
                    <span className="font-mono font-bold">{formatCurrency(calculatedData.totals.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-red-400">
                    <span>Balance Outstanding Due:</span>
                    <span className="font-mono font-bold">{formatCurrency(calculatedData.totals.balanceDueAmount)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-stone-400 pt-1">
                    <span>Resulting Payment Status:</span>
                    <span className="font-semibold text-stone-200">{calculatedData.totals.paymentStatus}</span>
                  </div>
                </div>

                <div className="pt-4">
                  <Button
                    type="submit"
                    variant="default"
                    isLoading={isLoading}
                    disabled={calculatedData.hasStockError}
                    className="w-full h-12 text-base font-bold bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer shadow-md"
                  >
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Complete Sale & Generate Invoice
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>

      {/* New Customer Modal */}
      {isCustomerModalOpen && (
        <CustomerModal
          isOpen={true}
          onClose={() => setIsCustomerModalOpen(false)}
          onSuccess={(newCust) => {
            setIsCustomerModalOpen(false);
            setCustomers([...customers, newCust]);
            setSelectedCustomerId(newCust._id);
          }}
        />
      )}
    </div>
  );
}

export default function NewSalePage() {
  return (
    <Suspense fallback={
      <div className="p-12 text-center text-stone-400 text-sm">
        Loading sales checkout workspace...
      </div>
    }>
      <NewSaleForm />
    </Suspense>
  );
}
