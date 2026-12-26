'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  Settings,
  Building2,
  FileBadge,
  CreditCard,
  CheckCircle,
  AlertCircle,
  FileText,
} from 'lucide-react';

export default function SettingsPage() {
  const [businessName, setBusinessName] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [tagline, setTagline] = useState('Wholesale & Retail Timber Depot');
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [email, setEmail] = useState('');

  // Address
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Kerala');
  const [stateCode, setStateCode] = useState('32');
  const [pincode, setPincode] = useState('');

  // Tax & Invoice
  const [gstin, setGstin] = useState('');
  const [pan, setPan] = useState('');
  const [invoicePrefix, setInvoicePrefix] = useState('INV-');
  const [defaultGstRate, setDefaultGstRate] = useState<number>(18);

  // Bank & UPI
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [branchName, setBranchName] = useState('');
  const [upiId, setUpiId] = useState('');

  const [terms, setTerms] = useState<string>(
    'Goods once sold will not be taken back without prior inspection.\nVolume measurements are based on standard timber depot formulas.\nPayment terms as agreed upon invoice generation.'
  );

  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadSettings() {
      try {
        const res = await fetch('/api/settings');
        if (res.ok) {
          const data = await res.json();
          const s = data.settings;
          if (s) {
            setBusinessName(s.businessName || '');
            setTradeName(s.tradeName || '');
            setTagline(s.tagline || '');
            setPhone(s.phone || '');
            setAlternatePhone(s.alternatePhone || '');
            setEmail(s.email || '');

            setLine1(s.address?.line1 || '');
            setLine2(s.address?.line2 || '');
            setCity(s.address?.city || '');
            setState(s.address?.state || 'Kerala');
            setStateCode(s.address?.stateCode || '32');
            setPincode(s.address?.pincode || '');

            setGstin(s.gstin || '');
            setPan(s.pan || '');
            setInvoicePrefix(s.invoicePrefix || 'INV-');
            setDefaultGstRate(s.defaultGstRate ?? 18);

            setBankName(s.bankDetails?.bankName || '');
            setAccountName(s.bankDetails?.accountName || '');
            setAccountNumber(s.bankDetails?.accountNumber || '');
            setIfscCode(s.bankDetails?.ifscCode || '');
            setBranchName(s.bankDetails?.branchName || '');
            setUpiId(s.bankDetails?.upiId || '');

            if (s.termsAndConditions && Array.isArray(s.termsAndConditions)) {
              setTerms(s.termsAndConditions.join('\n'));
            }
          }
        }
      } catch (err) {
        console.error('Failed to load settings:', err);
      } finally {
        setIsFetching(false);
      }
    }
    loadSettings();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setIsLoading(true);

    const payload = {
      businessName: businessName.trim(),
      tradeName: tradeName.trim() || undefined,
      tagline: tagline.trim() || undefined,
      address: {
        line1: line1.trim(),
        line2: line2.trim() || undefined,
        city: city.trim(),
        state: state.trim(),
        stateCode: stateCode.trim(),
        pincode: pincode.trim(),
      },
      phone: phone.trim(),
      alternatePhone: alternatePhone.trim() || undefined,
      email: email.trim() || undefined,
      gstin: gstin.trim().toUpperCase() || undefined,
      pan: pan.trim().toUpperCase() || undefined,
      invoicePrefix: invoicePrefix.trim() || 'INV-',
      defaultGstRate: Number(defaultGstRate) || 18,
      bankDetails: {
        bankName: bankName.trim() || undefined,
        accountName: accountName.trim() || undefined,
        accountNumber: accountNumber.trim() || undefined,
        ifscCode: ifscCode.trim() || undefined,
        branchName: branchName.trim() || undefined,
        upiId: upiId.trim() || undefined,
      },
      termsAndConditions: terms
        .split('\n')
        .map((t) => t.trim())
        .filter((t) => t.length > 0),
    };

    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        const details = Object.values(data.details ?? {}).flat().filter((value): value is string => typeof value === 'string');
        setError(details.join(' ') || data.error || 'Failed to update business settings.');
        setIsLoading(false);
        return;
      }

      setSuccessMessage('Business profile and invoice settings saved successfully.');
      setIsLoading(false);
    } catch {
      setError('Network error occurred.');
      setIsLoading(false);
    }
  };

  if (isFetching) {
    return (
      <div className="p-12 text-center text-stone-400 text-sm">
        <Settings className="w-8 h-8 mx-auto mb-2 animate-spin opacity-50" />
        Loading settings...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
          Business & GST Invoice Settings
        </h1>
        <p className="text-sm text-stone-600">
          Configure company profile, Kerala GSTIN, banking details, and printable invoice layout
        </p>
      </div>

      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {(gstin === '32AAAAA0000A1Z5' || accountNumber === '12345678901' || upiId === 'timbertraders@upi') && (
        <div role="alert" className="p-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-sm space-y-1">
          <p className="font-semibold">Sample details need updating before creating invoices.</p>
          {gstin === '32AAAAA0000A1Z5' && <p>Replace the sample GSTIN with your registered business GSTIN.</p>}
          {(accountNumber === '12345678901' || upiId === 'timbertraders@upi') && (
            <p>Clear or replace the sample bank account and UPI details, then save.</p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Business Profile */}
        <Card className="border-stone-300 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50">
            <CardTitle className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-800" />
              <span>1. Company Identification & Contact</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Business Name"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                required
              />
              <Input
                label="Tagline / Description"
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Primary Phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
              <Input
                label="Alternate Phone"
                type="tel"
                value={alternatePhone}
                onChange={(e) => setAlternatePhone(e.target.value)}
              />
              <Input
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-3 pt-2">
              <div className="text-xs font-bold text-stone-700 uppercase tracking-wider">
                Depot / Yard Address
              </div>
              <Input
                label="Address Line 1"
                type="text"
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                required
              />
              <div className="grid grid-cols-3 gap-2">
                <Input
                  label="City / Town"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                />
                <Input
                  label="State"
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  required
                />
                <Input
                  label="Pincode"
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  required
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. GST & Tax Identification */}
        <Card className="border-stone-300 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50">
            <CardTitle className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <FileBadge className="w-4 h-4 text-emerald-800" />
              <span>2. GST & Invoicing Configuration</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Business GSTIN"
                type="text"
                placeholder="e.g. 32AAAAA0000A1Z5"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                helperText="Appears on Tax Invoices"
              />
              <Input
                label="Income Tax PAN"
                type="text"
                placeholder="e.g. AAAAA0000A"
                value={pan}
                onChange={(e) => setPan(e.target.value.toUpperCase())}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <Input
                label="Invoice Number Prefix"
                type="text"
                value={invoicePrefix}
                onChange={(e) => setInvoicePrefix(e.target.value)}
                helperText="e.g. INV- -> INV-0001"
                required
              />
              <Input
                label="Default GST Rate (%)"
                type="number"
                min="0"
                max="100"
                step="1"
                value={defaultGstRate}
                onChange={(e) => setDefaultGstRate(parseFloat(e.target.value) || 0)}
                helperText="Standard rate (e.g. 18% for Cut Timber/Logs)"
                required
              />
            </div>
          </CardContent>
        </Card>

        {/* 3. Bank & UPI Details */}
        <Card className="border-stone-300 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50">
            <CardTitle className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-800" />
              <span>3. Bank Account & UPI for Invoice Footer</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Bank Name"
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g. State Bank of India"
              />
              <Input
                label="Account Beneficiary Name"
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="e.g. Timber Traders"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Account Number"
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="e.g. 12345678901"
              />
              <Input
                label="IFSC Code"
                type="text"
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                placeholder="e.g. SBIN0001234"
              />
              <Input
                label="UPI ID / VPA"
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. business@upi"
              />
            </div>
          </CardContent>
        </Card>

        {/* 4. Terms & Conditions */}
        <Card className="border-stone-300 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50">
            <CardTitle className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-800" />
              <span>4. Terms & Conditions (Invoice Footer)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-2">
            <label className="text-xs font-semibold text-stone-700 block">
              Enter each condition on a separate line:
            </label>
            <textarea
              rows={4}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white p-3 text-xs text-stone-900 focus:border-emerald-700 focus:outline-none font-mono"
            />
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="submit"
            variant="default"
            isLoading={isLoading}
            className="h-11 px-8 font-semibold text-sm"
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            Save Business Settings
          </Button>
        </div>
      </form>
    </div>
  );
}
