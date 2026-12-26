'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { calculateCutTimberPrice } from '@/lib/calculations/cutTimber';
import { formatCurrency, formatVolume } from '@/lib/utils';
import { RateUnit } from '@/types';
import { Box, RotateCcw, Info } from 'lucide-react';

export function CutTimberCalculator() {
  const [thickness, setThickness] = useState<string>('2.5');
  const [width, setWidth] = useState<string>('4.0');
  const [length, setLength] = useState<string>('10.0');
  const [quantity, setQuantity] = useState<string>('12');
  const [unitRate, setUnitRate] = useState<string>('1850');
  const [rateUnit, setRateUnit] = useState<RateUnit>('PER_CFT');

  const calculation = useMemo(() => {
    const t = parseFloat(thickness) || 0;
    const w = parseFloat(width) || 0;
    const l = parseFloat(length) || 0;
    const q = parseInt(quantity, 10) || 0;
    const r = parseFloat(unitRate) || 0;

    return calculateCutTimberPrice({
      thickness: t,
      width: w,
      length: l,
      quantity: q,
      unitRate: r,
      rateUnit,
    });
  }, [thickness, width, length, quantity, unitRate, rateUnit]);

  const handleReset = () => {
    setThickness('2.5');
    setWidth('4.0');
    setLength('10.0');
    setQuantity('1');
    setUnitRate('0');
    setRateUnit('PER_CFT');
  };

  return (
    <Card className="border-stone-300 shadow-sm bg-white">
      <CardHeader className="border-b border-stone-100 bg-stone-50/50 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-800 text-amber-100 flex items-center justify-center">
              <Box className="w-4 h-4" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-stone-900">
                Cut Timber Calculator (Sawn Wood)
              </CardTitle>
              <CardDescription className="text-xs text-stone-500">
                Calculate volume in CFT and estimated amount based on dimensions
              </CardDescription>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-stone-500 hover:text-stone-800 text-xs h-8"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            Reset
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Inputs */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <Input
                label="Thickness (Inches)"
                type="number"
                step="0.25"
                min="0"
                value={thickness}
                onChange={(e) => setThickness(e.target.value)}
                placeholder="e.g. 2.5"
              />
              <Input
                label="Width (Inches)"
                type="number"
                step="0.25"
                min="0"
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                placeholder="e.g. 4.0"
              />
              <Input
                label="Length (Feet)"
                type="number"
                step="0.5"
                min="0"
                value={length}
                onChange={(e) => setLength(e.target.value)}
                placeholder="e.g. 10.0"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <Input
                label="Quantity (Pieces)"
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g. 1"
              />

              <div>
                <label className="text-sm font-medium text-stone-700 block mb-1.5">
                  Price Unit
                </label>
                <div className="grid grid-cols-2 gap-1 bg-stone-100 p-1 rounded-lg border border-stone-300">
                  <button
                    type="button"
                    onClick={() => setRateUnit('PER_CFT')}
                    className={`text-xs font-semibold py-1.5 rounded cursor-pointer transition-colors ${
                      rateUnit === 'PER_CFT'
                        ? 'bg-emerald-800 text-white shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    / CFT
                  </button>
                  <button
                    type="button"
                    onClick={() => setRateUnit('PER_PIECE')}
                    className={`text-xs font-semibold py-1.5 rounded cursor-pointer transition-colors ${
                      rateUnit === 'PER_PIECE'
                        ? 'bg-emerald-800 text-white shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    / Piece
                  </button>
                </div>
              </div>

              <Input
                label={`Rate (₹ ${rateUnit === 'PER_CFT' ? 'per CFT' : 'per Piece'})`}
                type="number"
                step="any"
                min="0"
                value={unitRate}
                onChange={(e) => setUnitRate(e.target.value)}
                placeholder="e.g. 1850"
              />
            </div>

            {/* Formula Reference info */}
            <div className="p-3 bg-stone-50 rounded-lg border border-stone-200 text-stone-600 text-xs flex items-start gap-2">
              <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-stone-800">Kerala Trade Formula: </span>
                <span className="font-mono text-emerald-900">
                  (Thickness″ × Width″ × Length′) ÷ 144 = CFT per piece
                </span>
              </div>
            </div>
          </div>

          {/* Result Card */}
          <div className="lg:col-span-5 bg-gradient-to-br from-stone-900 to-stone-800 text-white rounded-xl p-5 flex flex-col justify-between shadow-inner">
            <div>
              <div className="text-xs uppercase tracking-wider text-amber-200 font-semibold mb-3">
                Calculation Output
              </div>

              <div className="space-y-4">
                <div>
                  <div className="text-xs text-stone-400">Total Volume</div>
                  <div className="text-3xl font-extrabold text-amber-100 tracking-tight">
                    {formatVolume(calculation.totalVolumeCft, 'CFT')}
                  </div>
                  <div className="text-xs text-stone-400 mt-0.5">
                    {calculation.unitVolumeCft.toFixed(4)} CFT per single piece
                  </div>
                </div>

                <div className="border-t border-stone-700 pt-3 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-stone-400">Pieces Count:</span>
                    <div className="text-sm font-bold text-stone-200">{calculation.quantity} pcs</div>
                  </div>
                  <div>
                    <span className="text-stone-400">Applied Rate:</span>
                    <div className="text-sm font-bold text-stone-200">
                      ₹{calculation.unitRate} {calculation.rateUnit === 'PER_CFT' ? '/ CFT' : '/ pc'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-stone-700 pt-4 mt-6">
              <div className="text-xs text-stone-300 font-medium">Estimated Amount (Taxable)</div>
              <div className="text-2xl font-black text-emerald-400">
                {formatCurrency(calculation.taxableAmount)}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
