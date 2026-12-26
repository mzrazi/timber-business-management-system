'use client';

import type { ApiCustomer } from '@/types/api';

import React, { useState, useEffect, useCallback } from 'react';
import { CustomerTable } from '@/components/customers/CustomerTable';
import { CustomerModal } from '@/components/customers/CustomerModal';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Users, UserPlus, FileBadge, Building2 } from 'lucide-react';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<ApiCustomer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const fetchCustomers = useCallback(async () => {
    try {
      const res = await fetch('/api/customers');
      setError(null);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to load customers.');
        setIsLoading(false);
        return;
      }

      setCustomers(data.customers || []);
    } catch {
      setError('Network error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void fetchCustomers();
    });
    return () => { active = false; };
  }, [fetchCustomers]);

  const totalCount = customers.length;
  const gstinCount = customers.filter((c) => !!c.gstin).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
            Customer Directory
          </h1>
          <p className="text-sm text-stone-600">
            Manage timber buyers, builders, contact profiles, and GST details
          </p>
        </div>

        <Button
          variant="default"
          onClick={() => setIsAddModalOpen(true)}
          className="h-10 text-xs font-semibold shadow-sm"
        >
          <UserPlus className="w-4 h-4 mr-1.5" />
          Register Customer
        </Button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Total Customers
              </p>
              <h3 className="text-2xl font-bold text-stone-900 mt-1">{totalCount} clients</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                GST Registered Buyers
              </p>
              <h3 className="text-2xl font-bold text-stone-900 mt-1">{gstinCount} buyers</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center">
              <FileBadge className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Regional State
              </p>
              <h3 className="text-2xl font-bold text-stone-900 mt-1">Kerala (32)</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-800 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table */}
      {isLoading ? (
        <Card className="p-12 text-center text-stone-400 text-sm">
          <Users className="w-8 h-8 mx-auto mb-2 animate-pulse opacity-50" />
          Loading customer records...
        </Card>
      ) : error ? (
        <Card className="p-8 text-center bg-red-50 border-red-200 text-red-700 text-sm">
          {error}
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={fetchCustomers}>
              Retry
            </Button>
          </div>
        </Card>
      ) : (
        <CustomerTable initialCustomers={customers} onRefresh={fetchCustomers} />
      )}

      {/* Add Customer Modal */}
      {isAddModalOpen && (
        <CustomerModal
          isOpen={true}
          onClose={() => setIsAddModalOpen(false)}
          onSuccess={() => {
            setIsAddModalOpen(false);
            fetchCustomers();
          }}
        />
      )}
    </div>
  );
}
