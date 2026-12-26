'use client';

import type { ApiCustomer } from '@/types/api';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Users, X, AlertCircle } from 'lucide-react';

interface CustomerModalProps {
  customer?: ApiCustomer; // If provided, modal is in Edit mode
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (savedCustomer: ApiCustomer) => void;
}

export function CustomerModal(props: CustomerModalProps) {
  if (!props.isOpen) return null;
  return <CustomerForm key={props.customer?._id || 'new'} {...props} />;
}

function CustomerForm({
  customer,
  isOpen,
  onClose,
  onSuccess,
}: CustomerModalProps) {
  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [secondaryPhone, setSecondaryPhone] = useState(customer?.secondaryPhone || '');
  const [email, setEmail] = useState(customer?.email || '');
  const [street, setStreet] = useState(customer?.address?.street || '');
  const [city, setCity] = useState(customer?.address?.city || '');
  const [state, setState] = useState(customer?.address?.state || 'Kerala');
  const [stateCode] = useState(customer?.address?.stateCode || '32');
  const [pincode, setPincode] = useState(customer?.address?.pincode || '');
  const [gstin, setGstin] = useState(customer?.gstin || '');
  const [pan, setPan] = useState(customer?.pan || '');
  const [notes, setNotes] = useState(customer?.notes || '');

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const isEdit = !!customer?._id;

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Customer name is required.');
      return;
    }

    if (!phone.trim() || phone.trim().length < 10) {
      setError('A valid phone number (at least 10 digits) is required.');
      return;
    }

    const payload = {
      name: name.trim(),
      phone: phone.trim(),
      secondaryPhone: secondaryPhone.trim() || undefined,
      email: email.trim() || undefined,
      address: {
        street: street.trim() || undefined,
        city: city.trim() || undefined,
        state: state.trim() || 'Kerala',
        stateCode: stateCode.trim() || '32',
        pincode: pincode.trim() || undefined,
      },
      gstin: gstin.trim().toUpperCase(),
      pan: pan.trim().toUpperCase(),
      notes: notes.trim() || undefined,
    };

    setIsLoading(true);

    try {
      const url = isEdit ? `/api/customers/${customer._id}` : '/api/customers';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        const details = Object.values(data.details ?? {}).flat().filter((value): value is string => typeof value === 'string');
        setError(details.join(' ') || data.error || 'Failed to save customer.');
        setIsLoading(false);
        return;
      }

      onSuccess(data.customer);
      onClose();
    } catch {
      setError('Network or server error occurred.');
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full border border-stone-300 shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-stone-200 bg-stone-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-800 text-amber-100 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900">
                {isEdit ? 'Edit Customer Details' : 'Register New Customer'}
              </h3>
              <p className="text-xs text-stone-500">
                Customer account profile, contact information & GSTIN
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

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Basic Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Customer / Business Name"
              type="text"
              placeholder="e.g. Mathew Builders / Anoop Varghese"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Primary Phone Number"
              type="tel"
              placeholder="e.g. 9847012345"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Secondary Phone (Optional)"
              type="tel"
              placeholder="e.g. 9447098765"
              value={secondaryPhone}
              onChange={(e) => setSecondaryPhone(e.target.value)}
            />
            <Input
              label="Email Address (Optional)"
              type="email"
              placeholder="e.g. contact@builder.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {/* GST & Tax details */}
          <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
            <div className="text-xs font-bold text-stone-700 uppercase tracking-wider">
              Tax & GST Identification (Optional)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Customer GSTIN"
                type="text"
                placeholder="e.g. 32AAAAA0000A1Z5"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                helperText="15-digit GSTIN if registered"
              />
              <Input
                label="PAN Number"
                type="text"
                placeholder="e.g. AAAAA0000A"
                value={pan}
                onChange={(e) => setPan(e.target.value.toUpperCase())}
              />
            </div>
          </div>

          {/* Address */}
          <div className="space-y-3">
            <div className="text-xs font-bold text-stone-700 uppercase tracking-wider">
              Address & Location
            </div>
            <Input
              label="Street / Site Address"
              type="text"
              placeholder="e.g. Near St. Mary Church, Main Road"
              value={street}
              onChange={(e) => setStreet(e.target.value)}
            />
            <div className="grid grid-cols-3 gap-2">
              <Input
                label="City / Town"
                type="text"
                placeholder="e.g. Perumbavoor"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              <Input
                label="State"
                type="text"
                value={state}
                onChange={(e) => setState(e.target.value)}
              />
              <Input
                label="Pincode"
                type="text"
                placeholder="e.g. 683542"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 block">
              Customer Notes / Credit Preferences
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Regular wholesale contractor, prefers Teak sawn wood"
              className="w-full rounded-lg border border-stone-300 bg-white p-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none"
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
              {isEdit ? 'Save Changes' : 'Register Customer'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
