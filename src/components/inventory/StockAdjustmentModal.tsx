'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TransactionType } from '@/types';
import { AlertCircle, SlidersHorizontal, X } from 'lucide-react';

interface StockAdjustmentModalProps {
  item: {
    _id: string;
    itemCode: string;
    woodType: string;
    quantity: number;
    defaultSellingRate: number;
    volumeUnit: string;
  };
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function StockAdjustmentModal({
  item,
  isOpen,
  onClose,
  onSuccess,
}: StockAdjustmentModalProps) {
  const [transactionType, setTransactionType] = useState<TransactionType>('ADJUSTMENT_ADD');
  const [quantity, setQuantity] = useState<string>('1');
  const [reason, setReason] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const isDeduction = transactionType === 'ADJUSTMENT_SUB' || transactionType === 'DAMAGED_LOST';
  const qtyNum = parseInt(quantity, 10) || 0;
  const projectedQuantity = isDeduction ? item.quantity - qtyNum : item.quantity + qtyNum;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (qtyNum <= 0) {
      setError('Please enter a valid quantity greater than 0.');
      return;
    }

    if (projectedQuantity < 0) {
      setError(`Cannot deduct ${qtyNum} pieces. Current stock is only ${item.quantity}.`);
      return;
    }

    if (!reason.trim() || reason.trim().length < 3) {
      setError('Please provide an explanatory reason for this adjustment.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch(`/api/inventory/${item._id}/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionType,
          quantity: qtyNum,
          reason: reason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to adjust stock.');
        setIsLoading(false);
        return;
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError('Network or server error occurred.');
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-stone-300 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-stone-200 bg-stone-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-800 text-amber-100 flex items-center justify-center">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900">Stock Adjustment</h3>
              <p className="text-xs text-stone-500 font-mono">
                {item.itemCode} • {item.woodType}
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

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Current vs Projected Stock */}
          <div className="grid grid-cols-2 gap-3 p-3 bg-stone-100 rounded-xl border border-stone-200 text-center">
            <div>
              <div className="text-[11px] text-stone-500 font-medium">Current Stock</div>
              <div className="text-xl font-bold text-stone-900">{item.quantity} pcs</div>
            </div>
            <div>
              <div className="text-[11px] text-stone-500 font-medium">Projected New Stock</div>
              <div
                className={`text-xl font-bold ${
                  projectedQuantity < 0 ? 'text-red-600' : 'text-emerald-800'
                }`}
              >
                {projectedQuantity} pcs
              </div>
            </div>
          </div>

          {/* Adjustment Type */}
          <div>
            <label className="text-xs font-semibold text-stone-700 block mb-1.5">
              Adjustment Type
            </label>
            <select
              value={transactionType}
              onChange={(e) => setTransactionType(e.target.value as TransactionType)}
              className="w-full h-11 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none"
            >
              <option value="STOCK_IN">Stock Arrival / Intake (+)</option>
              <option value="ADJUSTMENT_ADD">Correction / Found Stock (+)</option>
              <option value="ADJUSTMENT_SUB">Correction / Inventory Reduction (-)</option>
              <option value="DAMAGED_LOST">Damaged / Decayed / Lost Wood (-)</option>
              <option value="SALE_RETURN">Customer Sale Return (+)</option>
            </select>
          </div>

          {/* Quantity */}
          <Input
            label="Quantity to Adjust (Pieces)"
            type="number"
            min="1"
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />

          {/* Reason / Notes */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700 block">
              Audit Reason / Note <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Physical inventory count correction, or damaged during transport"
              className="w-full rounded-lg border border-stone-300 bg-white p-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none"
              required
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
              variant={isDeduction ? 'danger' : 'default'}
              isLoading={isLoading}
              className="text-xs"
            >
              Confirm Adjustment
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
