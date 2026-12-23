'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatDate, formatVolume, numberToIndianWords } from '@/lib/utils';
import { Printer, ArrowLeft, Trees, FileText } from 'lucide-react';

export default function PrintInvoicePage() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params.id as string;

  const [sale, setSale] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInvoiceData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [saleRes, settingsRes] = await Promise.all([
        fetch(`/api/sales/${invoiceId}`),
        fetch('/api/settings'),
      ]);

      if (!saleRes.ok) {
        setError('Invoice not found.');
        setIsLoading(false);
        return;
      }

      const saleData = await saleRes.json();
      setSale(saleData.sale);

      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        setSettings(settingsData.settings);
      }
    } catch (err: any) {
      setError('Network error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [invoiceId]);

  useEffect(() => {
    if (invoiceId) {
      fetchInvoiceData();
    }
  }, [invoiceId, fetchInvoiceData]);

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-100 text-stone-500 text-sm">
        <FileText className="w-8 h-8 mx-auto mb-2 animate-pulse text-emerald-800" />
        <span>Preparing printable Tax Invoice...</span>
      </div>
    );
  }

  if (error || !sale) {
    return (
      <div className="p-8 max-w-lg mx-auto mt-12 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm space-y-3 text-center">
        <p>{error || 'Invoice not found'}</p>
        <Button variant="outline" size="sm" onClick={() => router.back()}>
          Go Back
        </Button>
      </div>
    );
  }

  const isIntraState = sale.taxType === 'INTRA_STATE';
  const biz = settings || {
    businessName: 'Timber Traders',
    tagline: 'Wholesale & Retail Timber Depot',
    address: {
      line1: 'Main Timber Market Road',
      city: 'Perumbavoor',
      state: 'Kerala',
      stateCode: '32',
      pincode: '683542',
    },
    phone: '9847000000',
    gstin: '32AAAAA0000A1Z5',
    bankDetails: {
      bankName: 'State Bank of India',
      accountName: 'Timber Traders',
      accountNumber: '12345678901',
      ifscCode: 'SBIN0001234',
      branchName: 'Perumbavoor Branch',
      upiId: 'timbertraders@upi',
    },
    termsAndConditions: [
      'Goods once sold will not be taken back without prior inspection.',
      'Volume measurements are based on standard timber depot formulas.',
      'Payment terms as agreed upon invoice generation.',
    ],
  };

  return (
    <div className="min-h-screen bg-stone-200 py-6 sm:py-8 print:p-0 print:bg-white text-stone-900 font-sans">
      {/* Print Toolbar (Hidden during actual print) */}
      <div className="max-w-4xl mx-auto px-4 mb-6 flex items-center justify-between print:hidden">
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.back()}
          className="bg-white hover:bg-stone-50 border-stone-300 text-stone-700 h-9"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Back to Dashboard
        </Button>

        <Button
          variant="default"
          size="sm"
          onClick={handlePrint}
          className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold h-9 px-5 shadow-sm"
        >
          <Printer className="w-4 h-4 mr-1.5" />
          Print / Save PDF
        </Button>
      </div>

      {/* Printable A4 Document Sheet */}
      <div className="max-w-4xl mx-auto bg-white p-8 sm:p-10 rounded-2xl shadow-xl print:shadow-none print:p-6 print:rounded-none border border-stone-300 print:border-none">
        {/* Document Header */}
        <div className="border-b-2 border-stone-800 pb-4 mb-4">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-800 text-amber-200 flex items-center justify-center print:border print:border-black">
                  <Trees className="w-5 h-5" />
                </div>
                <h1 className="text-2xl font-black tracking-tight text-stone-900 uppercase">
                  {biz.businessName}
                </h1>
              </div>
              {biz.tagline && (
                <p className="text-xs text-stone-500 font-medium">{biz.tagline}</p>
              )}
              <div className="text-xs text-stone-600 leading-relaxed pt-1">
                <div>
                  {biz.address?.line1}, {biz.address?.city}, {biz.address?.state} - {biz.address?.pincode}
                </div>
                <div>
                  Phone: <span className="font-semibold text-stone-900">{biz.phone}</span>
                  {biz.email ? ` • Email: ${biz.email}` : ''}
                </div>
                <div className="font-mono pt-0.5">
                  <span className="font-bold text-stone-900">GSTIN: {biz.gstin}</span>
                  <span className="text-stone-500 ml-2">State Code: {biz.address?.stateCode || '32'} (Kerala)</span>
                </div>
              </div>
            </div>

            {/* Document Title Stamp */}
            <div className="text-right">
              <div className="inline-block px-3 py-1 bg-stone-900 text-white text-xs font-extrabold uppercase tracking-widest rounded print:border print:border-black">
                TAX INVOICE
              </div>
              <div className="mt-2 text-xs text-stone-600">
                <div>Original for Recipient</div>
              </div>
            </div>
          </div>
        </div>

        {/* Invoice Meta & Billed-To Grid */}
        <div className="grid grid-cols-2 gap-4 border border-stone-300 rounded-lg p-3.5 mb-4 text-xs">
          {/* Invoice Details */}
          <div className="space-y-1 border-r border-stone-200 pr-3">
            <div className="flex justify-between">
              <span className="text-stone-500">Invoice Number:</span>
              <span className="font-mono font-bold text-stone-900 text-sm">{sale.invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Invoice Date:</span>
              <span className="font-semibold text-stone-900">{formatDate(sale.saleDate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Place of Supply:</span>
              <span className="font-medium text-stone-800">
                {isIntraState ? 'Kerala (32)' : 'Inter-State'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">Payment Status:</span>
              <span className="font-bold uppercase text-emerald-800">{sale.paymentStatus}</span>
            </div>
          </div>

          {/* Billed To Customer */}
          <div className="space-y-1 pl-2">
            <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
              Billed To (Buyer):
            </div>
            <div className="font-bold text-stone-900 text-sm">
              {sale.customerSnapshot?.name}
            </div>
            <div className="text-stone-600">
              Phone: <span className="font-mono font-medium text-stone-900">{sale.customerSnapshot?.phone}</span>
            </div>
            {sale.customerSnapshot?.gstin && (
              <div className="font-mono text-stone-900">
                GSTIN: <span className="font-bold">{sale.customerSnapshot.gstin}</span>
              </div>
            )}
            <div className="text-stone-500 truncate">
              {sale.customerSnapshot?.address?.city || sale.customerSnapshot?.address?.street || 'Kerala'}
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="border border-stone-300 rounded-lg overflow-hidden mb-4">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-100 border-b border-stone-300 text-[10px] uppercase font-bold text-stone-700">
              <tr>
                <th className="px-2.5 py-2 text-center w-8">#</th>
                <th className="px-2.5 py-2">Description of Goods</th>
                <th className="px-2.5 py-2 text-center">HSN</th>
                <th className="px-2.5 py-2 text-center">Qty</th>
                <th className="px-2.5 py-2 text-right">Volume (CFT)</th>
                <th className="px-2.5 py-2 text-right">Rate</th>
                <th className="px-2.5 py-2 text-right">Taxable Value</th>
                {isIntraState ? (
                  <>
                    <th className="px-2 py-2 text-right">CGST</th>
                    <th className="px-2 py-2 text-right">SGST</th>
                  </>
                ) : (
                  <th className="px-2 py-2 text-right">IGST</th>
                )}
                <th className="px-2.5 py-2 text-right">Total (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 text-stone-800">
              {sale.items?.map((item: any, idx: number) => {
                const hsn = item.timberType === 'CUT_TIMBER' ? '4407' : '4403';
                return (
                  <tr key={idx} className="leading-tight">
                    <td className="px-2.5 py-2.5 text-center text-stone-500 font-mono">
                      {idx + 1}
                    </td>
                    <td className="px-2.5 py-2.5 font-medium text-stone-900">
                      <div>{item.itemDescription}</div>
                      <div className="text-[10px] text-stone-400 font-mono">
                        {item.timberType === 'CUT_TIMBER' ? 'Sawn Timber' : 'Round Wood Log'}
                      </div>
                    </td>
                    <td className="px-2.5 py-2.5 text-center font-mono text-stone-500">
                      {hsn}
                    </td>
                    <td className="px-2.5 py-2.5 text-center font-mono font-bold">
                      {item.quantity}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono">
                      {formatVolume(item.totalVolume, 'CFT')}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono">
                      {formatCurrency(item.unitRate)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono font-medium">
                      {formatCurrency(item.taxableAmount)}
                    </td>

                    {isIntraState ? (
                      <>
                        <td className="px-2 py-2.5 text-right font-mono text-stone-600">
                          <div>{formatCurrency(item.cgstAmount)}</div>
                          <div className="text-[9px] text-stone-400">({item.gstRatePercent / 2}%)</div>
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono text-stone-600">
                          <div>{formatCurrency(item.sgstAmount)}</div>
                          <div className="text-[9px] text-stone-400">({item.gstRatePercent / 2}%)</div>
                        </td>
                      </>
                    ) : (
                      <td className="px-2 py-2.5 text-right font-mono text-stone-600">
                        <div>{formatCurrency(item.igstAmount)}</div>
                        <div className="text-[9px] text-stone-400">({item.gstRatePercent}%)</div>
                      </td>
                    )}

                    <td className="px-2.5 py-2.5 text-right font-mono font-bold text-stone-900">
                      {formatCurrency(item.totalAmount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Calculation Totals & Words */}
        <div className="grid grid-cols-12 gap-4 mb-4 text-xs">
          {/* Amount in words & Bank Details */}
          <div className="col-span-7 space-y-3">
            <div className="p-3 bg-stone-50 border border-stone-200 rounded-lg">
              <span className="text-[10px] uppercase font-bold text-stone-500 block">
                Total Amount in Words:
              </span>
              <span className="font-bold text-stone-900 text-xs italic">
                {numberToIndianWords(sale.grandTotalAmount)}
              </span>
            </div>

            {/* Bank details for payment */}
            <div className="p-3 border border-stone-200 rounded-lg space-y-1 text-[11px] text-stone-700">
              <span className="font-bold text-stone-900 text-xs block">Bank Payment Details:</span>
              <div className="grid grid-cols-2 gap-1 font-mono">
                <div>Bank: <span className="font-semibold text-stone-900">{biz.bankDetails?.bankName}</span></div>
                <div>A/c Name: <span className="font-semibold text-stone-900">{biz.bankDetails?.accountName}</span></div>
                <div>A/c No: <span className="font-semibold text-stone-900">{biz.bankDetails?.accountNumber}</span></div>
                <div>IFSC: <span className="font-semibold text-stone-900">{biz.bankDetails?.ifscCode}</span></div>
              </div>
              {biz.bankDetails?.upiId && (
                <div className="pt-0.5 text-stone-600">
                  UPI ID: <span className="font-mono font-bold text-emerald-800">{biz.bankDetails.upiId}</span>
                </div>
              )}
            </div>
          </div>

          {/* Totals Table */}
          <div className="col-span-5 border border-stone-300 rounded-lg p-3 space-y-1.5 text-xs bg-stone-50/50">
            <div className="flex justify-between text-stone-600">
              <span>Taxable Value:</span>
              <span className="font-mono font-semibold text-stone-900">{formatCurrency(sale.subtotalTaxableAmount)}</span>
            </div>

            {isIntraState ? (
              <>
                <div className="flex justify-between text-stone-600">
                  <span>Central GST (CGST):</span>
                  <span className="font-mono font-medium">{formatCurrency(sale.totalCgstAmount)}</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>State GST (SGST):</span>
                  <span className="font-mono font-medium">{formatCurrency(sale.totalSgstAmount)}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-stone-600">
                <span>Integrated GST (IGST):</span>
                <span className="font-mono font-medium">{formatCurrency(sale.totalIgstAmount)}</span>
              </div>
            )}

            <div className="flex justify-between text-stone-600">
              <span>Total Tax Amount:</span>
              <span className="font-mono font-semibold text-stone-900">{formatCurrency(sale.totalTaxAmount)}</span>
            </div>

            {sale.roundOffAmount !== 0 && (
              <div className="flex justify-between text-stone-500 text-[11px]">
                <span>Round-off:</span>
                <span className="font-mono">
                  {sale.roundOffAmount >= 0 ? '+' : ''}
                  {sale.roundOffAmount.toFixed(2)}
                </span>
              </div>
            )}

            <div className="border-t-2 border-stone-800 pt-1.5 flex justify-between items-baseline font-black text-stone-900 text-sm">
              <span>Grand Total:</span>
              <span className="font-mono text-base text-emerald-900">{formatCurrency(sale.grandTotalAmount)}</span>
            </div>

            {/* Payment Summary */}
            <div className="pt-2 border-t border-stone-200 space-y-1 text-[11px]">
              <div className="flex justify-between text-emerald-800">
                <span>Amount Paid:</span>
                <span className="font-mono font-bold">{formatCurrency(sale.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-red-700">
                <span>Balance Due:</span>
                <span className="font-mono font-bold">{formatCurrency(sale.balanceDueAmount)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer: Terms & Signature */}
        <div className="grid grid-cols-2 gap-4 pt-3 border-t border-stone-300 text-xs">
          <div>
            <span className="font-bold text-stone-800 uppercase text-[10px] block mb-1">
              Terms & Conditions:
            </span>
            <ol className="list-decimal list-inside text-[10px] text-stone-500 space-y-0.5">
              {biz.termsAndConditions?.map((term: string, i: number) => (
                <li key={i}>{term}</li>
              ))}
            </ol>
          </div>

          <div className="text-right flex flex-col justify-between items-end h-24">
            <div className="text-[11px] font-bold text-stone-900 uppercase">
              For {biz.businessName}
            </div>
            <div className="border-t border-stone-400 w-48 text-center text-[10px] text-stone-500 pt-1">
              Authorized Signatory
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
