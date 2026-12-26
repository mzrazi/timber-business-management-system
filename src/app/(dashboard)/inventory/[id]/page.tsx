'use client';

import type { ApiInventory, ApiMovement } from '@/types/api';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { StockAdjustmentModal } from '@/components/inventory/StockAdjustmentModal';
import { formatCurrency, formatDate, formatVolume } from '@/lib/utils';
import {
  ArrowLeft,
  Package,
  History,
  SlidersHorizontal,
  Box,
  Cylinder,
  Calendar,
  Layers,
  Tag,
  } from 'lucide-react';

export default function ItemDetailPage() {
  const params = useParams();
  const itemId = params.id as string;

  const [item, setItem] = useState<ApiInventory | null>(null);
  const [transactions, setTransactions] = useState<ApiMovement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);

  const fetchItemData = useCallback(async () => {
    try {
      const res = await fetch(`/api/inventory/${itemId}`);
      setError(null);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to fetch item details.');
        setIsLoading(false);
        return;
      }

      setItem(data.item);
      setTransactions(data.transactions || []);
    } catch {
      setError('Network error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [itemId]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active && itemId) void fetchItemData();
    });
    return () => { active = false; };
  }, [itemId, fetchItemData]);

  if (isLoading) {
    return (
      <div className="p-12 text-center text-stone-400 text-sm">
        <Package className="w-8 h-8 mx-auto mb-2 animate-pulse opacity-50" />
        Loading stock details and transaction ledger...
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="p-8 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm space-y-3">
        <p>{error || 'Item not found'}</p>
        <Link href="/inventory">
          <Button variant="outline" size="sm">
            Back to Inventory
          </Button>
        </Link>
      </div>
    );
  }

  const isCut = item.timberType === 'CUT_TIMBER';
  const isLowStock = item.quantity <= (item.lowStockThreshold ?? 5);

  const getTransactionBadge = (type: string) => {
    switch (type) {
      case 'STOCK_IN':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">Stock Intake</span>;
      case 'SALE':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-blue-800">Sale</span>;
      case 'ADJUSTMENT_ADD':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800">+ Adjustment</span>;
      case 'ADJUSTMENT_SUB':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-orange-100 text-orange-800">- Adjustment</span>;
      case 'DAMAGED_LOST':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-red-100 text-red-800">Damaged / Lost</span>;
      case 'SALE_RETURN':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-purple-100 text-purple-800">Return</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-stone-100 text-stone-800">{type}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/inventory">
            <Button variant="ghost" size="sm" className="h-9 px-2 text-stone-600">
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-mono font-bold text-stone-900 tracking-tight">
                {item.itemCode}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  item.quantity === 0
                    ? 'bg-red-100 text-red-800'
                    : isLowStock
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-emerald-100 text-emerald-900'
                }`}
              >
                {item.quantity} in stock
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              {item.woodType} • {isCut ? 'Cut Sawn Timber' : 'Raw Round Wood Log'}
            </p>
          </div>
        </div>

        <Button
          variant="default"
          onClick={() => setIsAdjustModalOpen(true)}
          className="h-10 text-xs font-semibold"
        >
          <SlidersHorizontal className="w-4 h-4 mr-1.5" />
          Adjust Stock Quantity
        </Button>
      </div>

      {/* Item Overview Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Physical Dimensions */}
        <Card className="border-stone-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1.5">
              {isCut ? <Box className="w-4 h-4 text-emerald-700" /> : <Cylinder className="w-4 h-4 text-amber-700" />}
              <span>Dimensions & Specifications</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm pt-2">
            {isCut && item.cutDimensions && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-stone-500">Thickness:</span>
                  <span className="font-semibold text-stone-900">{item.cutDimensions.thickness} Inches</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-stone-500">Width:</span>
                  <span className="font-semibold text-stone-900">{item.cutDimensions.width} Inches</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-stone-500">Length:</span>
                  <span className="font-semibold text-stone-900">{item.cutDimensions.length} Feet</span>
                </div>
              </div>
            )}

            {!isCut && item.logDimensions && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-stone-500">
                    {item.logDimensions.dimensionType === 'GIRTH' ? 'Girth (ചുറ്റളവ്):' : 'Diameter:'}
                  </span>
                  <span className="font-semibold text-stone-900">
                    {item.logDimensions.dimensionValue} {item.logDimensions.dimensionUnit}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-stone-500">Log Length:</span>
                  <span className="font-semibold text-stone-900">
                    {item.logDimensions.length} {item.logDimensions.lengthUnit}
                  </span>
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-stone-100 flex justify-between text-xs">
              <span className="text-stone-500">Single Piece Volume:</span>
              <span className="font-mono font-bold text-emerald-800">
                {formatVolume(item.unitVolume, item.volumeUnit)}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Current Volume & Stock */}
        <Card className="border-stone-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-stone-700" />
              <span>Stock Quantities & Volume</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm pt-2">
            <div className="flex justify-between text-xs">
              <span className="text-stone-500">On-Hand Quantity:</span>
              <span className="font-bold text-stone-900 text-sm">{item.quantity} pieces</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-stone-500">Total Stock Volume:</span>
              <span className="font-mono font-bold text-stone-900 text-sm">
                {formatVolume(item.totalVolume, item.volumeUnit)}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-stone-500">Low Stock Alert:</span>
              <span className="text-stone-700">≤ {item.lowStockThreshold ?? 5} pieces</span>
            </div>
            <div className="flex justify-between text-xs pt-1">
              <span className="text-stone-500">Yard Location:</span>
              <span className="text-stone-700 font-medium">{item.location || 'Default Yard'}</span>
            </div>
          </CardContent>
        </Card>

        {/* Pricing & Commercial */}
        <Card className="border-stone-200 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold text-stone-500 uppercase tracking-wider flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-emerald-700" />
              <span>Pricing & Value</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm pt-2">
            <div className="flex justify-between text-xs">
              <span className="text-stone-500">Selling Rate:</span>
              <span className="font-bold text-emerald-800">
                {formatCurrency(item.defaultSellingRate)}{' '}
                <span className="text-[10px] text-stone-500 font-normal">
                  {item.rateUnit === 'PER_CFT' ? '/ CFT' : item.rateUnit === 'PER_PIECE' ? '/ pc' : '/ m³'}
                </span>
              </span>
            </div>
            {item.purchaseCost && (
              <div className="flex justify-between text-xs">
                <span className="text-stone-500">Purchase Cost:</span>
                <span className="text-stone-700">{formatCurrency(item.purchaseCost)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs">
              <span className="text-stone-500">Estimated Stock Value:</span>
              <span className="font-mono font-bold text-stone-900">
                {formatCurrency(
                  item.rateUnit === 'PER_CFT'
                    ? item.totalVolume * item.defaultSellingRate
                    : item.quantity * item.defaultSellingRate
                )}
              </span>
            </div>
            <div className="flex justify-between text-xs pt-1">
              <span className="text-stone-500">Registered On:</span>
              <span className="text-stone-600">{formatDate(item.createdAt)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transaction History / Audit Ledger */}
      <Card className="border-stone-300 shadow-sm bg-white overflow-hidden">
        <CardHeader className="border-b border-stone-200 bg-stone-50/80 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-emerald-800" />
              <CardTitle className="text-sm font-bold text-stone-900">
                Stock Movement & Audit Ledger
              </CardTitle>
            </div>
            <span className="text-xs text-stone-500 font-mono">
              {transactions.length} audit records
            </span>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-100/70 border-b border-stone-200 text-[10px] uppercase tracking-wider text-stone-600 font-semibold">
                <tr>
                  <th className="px-4 py-2.5">Date & Time</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5 text-center">Qty Change</th>
                  <th className="px-4 py-2.5 text-center">Stock: Before → After</th>
                  <th className="px-4 py-2.5 text-right">Volume: Before → After</th>
                  <th className="px-4 py-2.5">Reason / Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-800">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-stone-400">
                      No stock transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx._id} className="hover:bg-stone-50 transition-colors">
                      {/* Date */}
                      <td className="px-4 py-3 text-stone-600 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          <span>{formatDate(tx.createdAt)}</span>
                        </div>
                      </td>

                      {/* Transaction Type */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {getTransactionBadge(tx.transactionType)}
                      </td>

                      {/* Quantity Change */}
                      <td className="px-4 py-3 text-center font-bold font-mono">
                        <span
                          className={
                            tx.quantityChange > 0
                              ? 'text-emerald-700'
                              : tx.quantityChange < 0
                              ? 'text-red-700'
                              : 'text-stone-600'
                          }
                        >
                          {tx.quantityChange > 0 ? `+${tx.quantityChange}` : tx.quantityChange} pcs
                        </span>
                      </td>

                      {/* Stock: Before -> After */}
                      <td className="px-4 py-3 text-center font-mono text-stone-700 whitespace-nowrap">
                        <span className="text-stone-500">{tx.quantityBefore}</span>
                        <span className="mx-1 text-stone-400">→</span>
                        <span className="font-bold text-stone-900">{tx.quantityAfter} pcs</span>
                      </td>

                      {/* Volume: Before -> After */}
                      <td className="px-4 py-3 text-right font-mono text-stone-700 whitespace-nowrap">
                        <span className="text-stone-500">{tx.volumeBefore.toFixed(2)}</span>
                        <span className="mx-1 text-stone-400">→</span>
                        <span className="font-bold text-stone-900">{tx.volumeAfter.toFixed(2)} CFT</span>
                      </td>

                      {/* Reason / Reference */}
                      <td className="px-4 py-3 text-stone-600 max-w-xs truncate">
                        {tx.reason || tx.referenceType || '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Stock Adjustment Modal */}
      {isAdjustModalOpen && (
        <StockAdjustmentModal
          item={{
            _id: item._id,
            itemCode: item.itemCode,
            woodType: item.woodType,
            quantity: item.quantity,
            defaultSellingRate: item.defaultSellingRate,
            volumeUnit: item.volumeUnit,
          }}
          isOpen={true}
          onClose={() => setIsAdjustModalOpen(false)}
          onSuccess={() => {
            setIsAdjustModalOpen(false);
            fetchItemData();
          }}
        />
      )}
    </div>
  );
}
