'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { CustomerModal } from '@/components/customers/CustomerModal';
import {
  Users,
  Search,
  Phone,
  Edit2,
  ArrowUpRight,
  MapPin,
  FileBadge,
} from 'lucide-react';

interface CustomerData {
  _id: string;
  name: string;
  phone: string;
  secondaryPhone?: string;
  email?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    stateCode?: string;
    pincode?: string;
  };
  gstin?: string;
  pan?: string;
  notes?: string;
  createdAt: string;
}

interface CustomerTableProps {
  initialCustomers: CustomerData[];
  onRefresh: () => void;
}

export function CustomerTable({ initialCustomers, onRefresh }: CustomerTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomerForEdit, setSelectedCustomerForEdit] = useState<CustomerData | null>(null);

  const filteredCustomers = initialCustomers.filter((c) => {
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchName = c.name.toLowerCase().includes(q);
      const matchPhone = c.phone.includes(q) || (c.secondaryPhone && c.secondaryPhone.includes(q));
      const matchGstin = c.gstin?.toLowerCase().includes(q);
      const matchCity = c.address?.city?.toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchGstin && !matchCity) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Search Header */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search name, phone, city, GSTIN..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-10 pl-9 pr-4 rounded-lg border border-stone-300 bg-white text-xs text-stone-900 focus:border-emerald-700 focus:outline-none placeholder:text-stone-400"
          />
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
        </div>
      </div>

      {/* Customer Table */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-100/80 border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-600 font-semibold">
              <tr>
                <th className="px-4 py-3">Customer / Business</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">GSTIN / PAN</th>
                <th className="px-4 py-3">Registered On</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-stone-800">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-stone-400 text-sm">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No customers found matching your search.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer._id} className="hover:bg-stone-50/80 transition-colors">
                    {/* Name */}
                    <td className="px-4 py-3">
                      <Link
                        href={`/customers/${customer._id}`}
                        className="font-bold text-stone-900 hover:text-emerald-800 hover:underline block"
                      >
                        {customer.name}
                      </Link>
                      {customer.notes && (
                        <span className="text-[11px] text-stone-400 truncate max-w-xs block">
                          {customer.notes}
                        </span>
                      )}
                    </td>

                    {/* Contact */}
                    <td className="px-4 py-3 text-xs text-stone-700">
                      <div className="flex items-center gap-1 font-mono">
                        <Phone className="w-3 h-3 text-stone-400 shrink-0" />
                        <a
                          href={`tel:${customer.phone}`}
                          className="hover:text-emerald-800 hover:underline font-semibold"
                        >
                          {customer.phone}
                        </a>
                      </div>
                      {customer.secondaryPhone && (
                        <div className="text-[10px] text-stone-400 font-mono pl-4">
                          Alt: {customer.secondaryPhone}
                        </div>
                      )}
                    </td>

                    {/* Location */}
                    <td className="px-4 py-3 text-xs text-stone-600">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-stone-400 shrink-0" />
                        <span>
                          {customer.address?.city || customer.address?.street || 'Kerala'}
                        </span>
                      </div>
                    </td>

                    {/* GSTIN */}
                    <td className="px-4 py-3 text-xs">
                      {customer.gstin ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-[11px] font-semibold">
                          <FileBadge className="w-3 h-3" />
                          {customer.gstin}
                        </span>
                      ) : (
                        <span className="text-stone-400 text-xs italic">Unregistered</span>
                      )}
                    </td>

                    {/* Date */}
                    <td className="px-4 py-3 text-xs text-stone-500 whitespace-nowrap">
                      {formatDate(customer.createdAt)}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedCustomerForEdit(customer)}
                        className="h-8 px-2 text-xs text-stone-600 hover:text-emerald-800"
                        title="Edit Customer Details"
                      >
                        <Edit2 className="w-3.5 h-3.5 mr-1" />
                        Edit
                      </Button>

                      <Link href={`/customers/${customer._id}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 px-2 text-xs"
                          title="View Ledger & Sales History"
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

      {/* Edit Customer Modal */}
      {selectedCustomerForEdit && (
        <CustomerModal
          customer={selectedCustomerForEdit}
          isOpen={true}
          onClose={() => setSelectedCustomerForEdit(null)}
          onSuccess={() => {
            setSelectedCustomerForEdit(null);
            onRefresh();
          }}
        />
      )}
    </div>
  );
}
