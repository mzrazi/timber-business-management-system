'use client';

import type { ApiInventory } from '@/types/api';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { InventoryTable } from '@/components/inventory/InventoryTable';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Package, PlusCircle, AlertTriangle, Layers, TrendingUp } from 'lucide-react';
import { formatVolume } from '@/lib/utils';
import { totalInventoryVolumeCft } from '@/lib/calculations/volumeUnits';

export default function InventoryPage() {
  const [items, setItems] = useState<ApiInventory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInventory = useCallback(async () => {
    try {
      const res = await fetch('/api/inventory');
      setError(null);
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to load inventory.');
        setIsLoading(false);
        return;
      }
      setItems(data.items || []);
    } catch {
      setError('Network error occurred while fetching inventory.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void fetchInventory();
    });
    return () => { active = false; };
  }, [fetchInventory]);

  // Aggregate Metrics
  const totalItemsCount = items.length;
  const totalPiecesCount = items.reduce((acc, item) => acc + (item.quantity || 0), 0);
  const totalVolumeCft = totalInventoryVolumeCft(items);
  const lowStockCount = items.filter(
    (item) => item.quantity <= (item.lowStockThreshold ?? 5)
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
            Timber Inventory Management
          </h1>
          <p className="text-sm text-stone-600">
            Real-time stock quantities, calculated CFT volumes, and audit-backed transactions
          </p>
        </div>

        <Link href="/inventory/add">
          <Button variant="default" className="h-10 text-xs font-semibold shadow-sm">
            <PlusCircle className="w-4 h-4 mr-1.5" />
            Add New Stock
          </Button>
        </Link>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Total Stock
              </p>
              <h3 className="text-2xl font-bold text-stone-900 mt-1">{totalPiecesCount} pcs</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Total Volume
              </p>
              <h3 className="text-2xl font-bold text-stone-900 mt-1">
                {formatVolume(totalVolumeCft, 'CFT')}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-800 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Wood Varieties / SKUs
              </p>
              <h3 className="text-2xl font-bold text-stone-900 mt-1">{totalItemsCount} items</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className={`border ${
            lowStockCount > 0
              ? 'bg-amber-50/60 border-amber-300'
              : 'bg-white border-stone-200'
          }`}
        >
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider">
                Low Stock Items
              </p>
              <h3 className="text-2xl font-bold text-amber-950 mt-1">{lowStockCount} items</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-200/80 text-amber-900 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table */}
      {isLoading ? (
        <Card className="p-12 text-center text-stone-400 text-sm">
          <Package className="w-8 h-8 mx-auto mb-2 animate-pulse opacity-50" />
          Loading inventory records...
        </Card>
      ) : error ? (
        <Card className="p-8 text-center bg-red-50 border-red-200 text-red-700 text-sm">
          {error}
          <div className="mt-3">
            <Button variant="outline" size="sm" onClick={fetchInventory}>
              Retry
            </Button>
          </div>
        </Card>
      ) : (
        <InventoryTable initialItems={items} onRefresh={fetchInventory} />
      )}
    </div>
  );
}
