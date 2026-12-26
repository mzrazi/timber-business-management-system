'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { formatCurrency, formatVolume } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { StockAdjustmentModal } from '@/components/inventory/StockAdjustmentModal';
import {
  Package,
  Search,
  SlidersHorizontal,
  ArrowUpRight,
  AlertTriangle,
  Box,
  Cylinder,
} from 'lucide-react';

interface InventoryItemData {
  _id: string;
  itemCode: string;
  timberType: 'CUT_TIMBER' | 'RAW_LOG';
  woodType: string;
  cutDimensions?: {
    thickness: number;
    width: number;
    length: number;
  };
  logDimensions?: {
    dimensionValue: number;
    dimensionType: 'GIRTH' | 'DIAMETER';
    dimensionUnit: 'INCHES' | 'CM';
    length: number;
    lengthUnit: 'FEET' | 'METERS';
  };
  unitVolume: number;
  volumeUnit: 'CFT' | 'CBM';
  quantity: number;
  totalVolume: number;
  defaultSellingRate: number;
  rateUnit: 'PER_CFT' | 'PER_PIECE' | 'PER_CBM';
  lowStockThreshold?: number;
  location?: string;
}

interface InventoryTableProps {
  initialItems: InventoryItemData[];
  onRefresh: () => void;
}

export function InventoryTable({ initialItems, onRefresh }: InventoryTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [timberFilter, setTimberFilter] = useState<'ALL' | 'CUT_TIMBER' | 'RAW_LOG'>('ALL');
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [selectedItemForAdjustment, setSelectedItemForAdjustment] = useState<InventoryItemData | null>(null);

  const filteredItems = initialItems.filter((item) => {
    if (timberFilter !== 'ALL' && item.timberType !== timberFilter) {
      return false;
    }
    if (lowStockFilter && item.quantity > (item.lowStockThreshold ?? 5)) {
      return false;
    }
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchCode = item.itemCode.toLowerCase().includes(q);
      const matchWood = item.woodType.toLowerCase().includes(q);
      const matchLoc = item.location?.toLowerCase().includes(q);
      if (!matchCode && !matchWood && !matchLoc) return false;
    }
    return true;
  });

  const formatItemDimensions = (item: InventoryItemData) => {
    if (item.timberType === 'CUT_TIMBER' && item.cutDimensions) {
      const { thickness, width, length } = item.cutDimensions;
      return `${thickness}″ × ${width}″ × ${length}′`;
    }
    if (item.timberType === 'RAW_LOG' && item.logDimensions) {
      const { dimensionValue, dimensionType, length, lengthUnit } = item.logDimensions;
      const typeLabel = dimensionType === 'GIRTH' ? 'G' : 'D';
      const lenUnit = lengthUnit === 'FEET' ? '′' : 'm';
      return `${typeLabel}:${dimensionValue}″ × ${length}${lenUnit}`;
    }
    return '-';
  };

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search code, wood type, location..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-10 pl-9 pr-4 rounded-lg border border-stone-300 bg-white text-xs text-stone-900 focus:border-emerald-700 focus:outline-none placeholder:text-stone-400"
          />
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {/* Timber Type Filter */}
          <div className="flex bg-stone-200 p-1 rounded-lg border border-stone-300 text-xs shrink-0">
            <button
              type="button"
              onClick={() => setTimberFilter('ALL')}
              className={`px-3 py-1 rounded font-medium cursor-pointer transition-colors ${
                timberFilter === 'ALL'
                  ? 'bg-emerald-800 text-white shadow-xs font-semibold'
                  : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setTimberFilter('CUT_TIMBER')}
              className={`px-3 py-1 rounded font-medium cursor-pointer transition-colors ${
                timberFilter === 'CUT_TIMBER'
                  ? 'bg-emerald-800 text-white shadow-xs font-semibold'
                  : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              Cut Timber
            </button>
            <button
              type="button"
              onClick={() => setTimberFilter('RAW_LOG')}
              className={`px-3 py-1 rounded font-medium cursor-pointer transition-colors ${
                timberFilter === 'RAW_LOG'
                  ? 'bg-emerald-800 text-white shadow-xs font-semibold'
                  : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              Raw Logs
            </button>
          </div>

          {/* Low Stock Toggle */}
          <button
            type="button"
            onClick={() => setLowStockFilter(!lowStockFilter)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer shrink-0 transition-colors ${
              lowStockFilter
                ? 'bg-amber-100 border-amber-400 text-amber-900 font-semibold'
                : 'bg-white border-stone-300 text-stone-700 hover:bg-stone-50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
            <span>Low Stock</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-100/80 border-b border-stone-200 text-[11px] uppercase tracking-wider text-stone-600 font-semibold">
              <tr>
                <th className="px-4 py-3">Item Code</th>
                <th className="px-4 py-3">Wood Type</th>
                <th className="px-4 py-3">Dimensions</th>
                <th className="px-4 py-3 text-right">Unit Volume</th>
                <th className="px-4 py-3 text-center">Stock Qty</th>
                <th className="px-4 py-3 text-right">Total Volume</th>
                <th className="px-4 py-3 text-right">Rate</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-stone-800">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-stone-400 text-sm">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No inventory items found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isLowStock = item.quantity <= (item.lowStockThreshold ?? 5);
                  return (
                    <tr key={item._id} className="hover:bg-stone-50/80 transition-colors">
                      {/* Item Code */}
                      <td className="px-4 py-3 font-mono font-bold text-xs text-stone-900">
                        <div className="flex items-center gap-2">
                          <span
                            className={`p-1 rounded ${
                              item.timberType === 'CUT_TIMBER'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                            title={item.timberType === 'CUT_TIMBER' ? 'Cut Timber' : 'Raw Log'}
                          >
                            {item.timberType === 'CUT_TIMBER' ? (
                              <Box className="w-3.5 h-3.5" />
                            ) : (
                              <Cylinder className="w-3.5 h-3.5" />
                            )}
                          </span>
                          <Link
                            href={`/inventory/${item._id}`}
                            className="hover:underline hover:text-emerald-800"
                          >
                            {item.itemCode}
                          </Link>
                        </div>
                      </td>

                      {/* Wood Type */}
                      <td className="px-4 py-3 font-medium text-stone-900">
                        {item.woodType}
                      </td>

                      {/* Dimensions */}
                      <td className="px-4 py-3 font-mono text-xs text-stone-600">
                        {formatItemDimensions(item)}
                      </td>

                      {/* Unit Volume */}
                      <td className="px-4 py-3 text-right font-mono text-xs text-stone-600">
                          {formatVolume(item.unitVolume, item.volumeUnit)}
                      </td>

                      {/* Stock Quantity */}
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            item.quantity === 0
                              ? 'bg-red-100 text-red-800'
                              : isLowStock
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {item.quantity} pcs
                        </span>
                      </td>

                      {/* Total Volume */}
                      <td className="px-4 py-3 text-right font-mono font-bold text-xs text-stone-900">
                        {formatVolume(item.totalVolume, item.volumeUnit)}
                      </td>

                      {/* Rate */}
                      <td className="px-4 py-3 text-right text-xs">
                        <span className="font-semibold text-stone-900">
                          {formatCurrency(item.defaultSellingRate)}
                        </span>
                        <span className="text-[10px] text-stone-400 block">
                          {item.rateUnit === 'PER_CFT' ? '/ CFT' : item.rateUnit === 'PER_PIECE' ? '/ pc' : '/ m³'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedItemForAdjustment(item)}
                          className="h-8 px-2 text-xs text-stone-600 hover:text-emerald-800"
                          title="Adjust Stock Quantity"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5 mr-1" />
                          Adjust
                        </Button>

                        <Link href={`/inventory/${item._id}`}>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 px-2 text-xs"
                            title="View Item History & Ledger"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Adjustment Modal */}
      {selectedItemForAdjustment && (
        <StockAdjustmentModal
          item={{
            _id: selectedItemForAdjustment._id,
            itemCode: selectedItemForAdjustment.itemCode,
            woodType: selectedItemForAdjustment.woodType,
            quantity: selectedItemForAdjustment.quantity,
            defaultSellingRate: selectedItemForAdjustment.defaultSellingRate,
            volumeUnit: selectedItemForAdjustment.volumeUnit,
          }}
          isOpen={true}
          onClose={() => setSelectedItemForAdjustment(null)}
          onSuccess={() => {
            setSelectedItemForAdjustment(null);
            onRefresh();
          }}
        />
      )}
    </div>
  );
}
