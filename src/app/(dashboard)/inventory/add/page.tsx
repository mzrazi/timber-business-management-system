'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { calculateCutTimberVolume } from '@/lib/calculations/cutTimber';
import { calculateRawLogVolume } from '@/lib/calculations/rawLogs';
import type { CreateInventoryItemInput } from '@/validators/inventory.schema';
import { formatVolume } from '@/lib/utils';
import { resolveStockCode } from '@/lib/client/stockCode';
import { TimberType, RateUnit } from '@/types';
import { ArrowLeft, Box, Cylinder, PlusCircle, AlertCircle, Info } from 'lucide-react';

const COMMON_WOOD_TYPES = [
  'Teak (തേക്ക്)',
  'Anjili (ആഞ്ഞിലി)',
  'Mahogany (മഹാഗണി)',
  'Acacia (അക്കേഷ്യ)',
  'Jackfruit (പ്ലാവ്)',
  'Rosewood (ഈട്ടി)',
  'Pinewood (പൈൻ)',
  'Other',
];

export default function AddInventoryPage() {
  const router = useRouter();

  const [timberType, setTimberType] = useState<TimberType>('CUT_TIMBER');
  const [woodTypeSelect, setWoodTypeSelect] = useState<string>(COMMON_WOOD_TYPES[0]);
  const [customWoodType, setCustomWoodType] = useState<string>('');
  
  // Cut Timber Dimensions
  const [thickness, setThickness] = useState<string>('2.5');
  const [width, setWidth] = useState<string>('4.0');
  const [length, setLength] = useState<string>('10.0');

  // Raw Log Dimensions
  const [dimensionValue, setDimensionValue] = useState<string>('48');
  const [dimensionType, setDimensionType] = useState<'GIRTH' | 'DIAMETER'>('GIRTH');
  const [dimensionUnit, setDimensionUnit] = useState<'INCHES' | 'CM'>('INCHES');
  const [logLength, setLogLength] = useState<string>('12.0');
  const [logLengthUnit, setLogLengthUnit] = useState<'FEET' | 'METERS'>('FEET');

  // Stock & Pricing
  const [initialQuantity, setInitialQuantity] = useState<string>('10');
  const [defaultSellingRate, setDefaultSellingRate] = useState<string>('1850');
  const [rateUnit, setRateUnit] = useState<RateUnit>('PER_CFT');
  const [purchaseCost, setPurchaseCost] = useState<string>('');
  const [itemCodeOverride, setItemCodeOverride] = useState<string | null>(null);
  const [location, setLocation] = useState<string>('Shed A');
  const [lowStockThreshold, setLowStockThreshold] = useState<string>('5');

  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const finalWoodType = woodTypeSelect === 'Other' ? customWoodType : woodTypeSelect;

  // Auto-generate SKU / Item Code when inputs change
  const generatedItemCode = useMemo(() => {
    const woodSlug = finalWoodType
      .replace(/\s*\(.*?\)\s*/g, '')
      .trim()
      .slice(0, 3)
      .toUpperCase() || 'WD';

    if (timberType === 'CUT_TIMBER') {
      const t = parseFloat(thickness) || 0;
      const w = parseFloat(width) || 0;
      const l = parseFloat(length) || 0;
      return `CT-${woodSlug}-${t}x${w}x${l}`;
    } else {
      const dim = parseFloat(dimensionValue) || 0;
      const l = parseFloat(logLength) || 0;
      const typeLabel = dimensionType === 'GIRTH' ? 'G' : 'D';
      return `RL-${woodSlug}-${typeLabel}${dim}x${l}`;
    }
  }, [
    timberType,
    finalWoodType,
    thickness,
    width,
    length,
    dimensionValue,
    dimensionType,
    logLength,
  ]);
  const itemCode = resolveStockCode(generatedItemCode, itemCodeOverride);

  // Live Unit Volume calculation
  const volumeCalculation = useMemo(() => {
    const qty = parseInt(initialQuantity, 10) || 0;

    if (timberType === 'CUT_TIMBER') {
      const t = parseFloat(thickness) || 0;
      const w = parseFloat(width) || 0;
      const l = parseFloat(length) || 0;

      const res = calculateCutTimberVolume({ thickness: t, width: w, length: l, quantity: qty });
      return {
        unitVolume: res.unitVolumeCft,
        totalVolume: res.totalVolumeCft,
        unit: 'CFT' as const,
      };
    } else {
      const dim = parseFloat(dimensionValue) || 0;
      const l = parseFloat(logLength) || 0;

      const res = calculateRawLogVolume({
        dimensionValue: dim,
        dimensionType,
        dimensionUnit,
        length: l,
        lengthUnit: logLengthUnit,
        quantity: qty,
        formula: 'HOPPUS_QUARTER_GIRTH',
      });
      return {
        unitVolume: res.unitVolumeCbm,
        totalVolume: res.totalVolumeCbm,
        unit: 'CBM' as const,
      };
    }
  }, [
    timberType,
    thickness,
    width,
    length,
    dimensionValue,
    dimensionType,
    dimensionUnit,
    logLength,
    logLengthUnit,
    initialQuantity,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!finalWoodType.trim()) {
      setError('Please specify a wood type.');
      return;
    }

    const dimensions = timberType === 'CUT_TIMBER' ? [thickness, width, length] : [dimensionValue, logLength];
    if (dimensions.some(value => !Number.isFinite(Number(value)) || Number(value) <= 0)) {
      setError('All dimensions must be greater than zero.');
      return;
    }

    if (!itemCode.trim()) {
      setError('Item code / SKU is required.');
      return;
    }

    const sellingRateNum = parseFloat(defaultSellingRate);
    if (!sellingRateNum || sellingRateNum <= 0) {
      setError('Please provide a valid selling rate.');
      return;
    }

    const initialQtyNum = parseInt(initialQuantity, 10) || 0;
    const purchaseCostNum = purchaseCost ? parseFloat(purchaseCost) : undefined;
    const thresholdNum = parseInt(lowStockThreshold, 10) || 5;

    const payload: CreateInventoryItemInput = {
      itemCode: itemCode.trim().toUpperCase(),
      timberType,
      woodType: finalWoodType.trim(),
      initialQuantity: initialQtyNum,
      purchaseCost: purchaseCostNum,
      defaultSellingRate: sellingRateNum,
      rateUnit,
      location: location.trim() || undefined,
      lowStockThreshold: thresholdNum,
    };

    if (timberType === 'CUT_TIMBER') {
      const t = parseFloat(thickness) || 0;
      const w = parseFloat(width) || 0;
      const l = parseFloat(length) || 0;
      if (t <= 0 || w <= 0 || l <= 0) {
        setError('All cut timber dimensions must be greater than 0.');
        return;
      }
      payload.cutDimensions = { thickness: t, width: w, length: l };
    } else {
      const dim = parseFloat(dimensionValue) || 0;
      const l = parseFloat(logLength) || 0;
      if (dim <= 0 || l <= 0) {
        setError('Log dimensions and length must be greater than 0.');
        return;
      }
      payload.logDimensions = {
        dimensionValue: dim,
        dimensionType,
        dimensionUnit,
        length: l,
        lengthUnit: logLengthUnit,
      };
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Failed to create inventory item.');
        setIsLoading(false);
        return;
      }

      router.push('/inventory');
      router.refresh();
    } catch {
      setError('Network or server error occurred.');
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/inventory">
            <Button variant="ghost" size="sm" className="h-9 px-2 text-stone-600">
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-stone-900 tracking-tight">Add New Stock</h1>
            <p className="text-xs text-stone-500">
              Record new cut timber or raw log inventory with automatic volume calculation
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Timber Type Selection */}
        <Card className="border-stone-300 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50">
            <CardTitle className="text-sm font-bold text-stone-900">
              1. Select Timber Classification
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => { setTimberType('CUT_TIMBER'); setRateUnit('PER_CFT'); }}
                className={`p-4 rounded-xl border-2 flex items-center gap-3 cursor-pointer text-left transition-all ${
                  timberType === 'CUT_TIMBER'
                    ? 'border-emerald-800 bg-emerald-50/50 text-emerald-950 shadow-xs'
                    : 'border-stone-200 hover:border-stone-300 text-stone-700 bg-white'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    timberType === 'CUT_TIMBER'
                      ? 'bg-emerald-800 text-white'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  <Box className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm">Cut Timber (Sawn Wood)</div>
                  <div className="text-xs text-stone-500">Thickness × Width × Length (CFT)</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => { setTimberType('RAW_LOG'); setRateUnit('PER_CBM'); }}
                className={`p-4 rounded-xl border-2 flex items-center gap-3 cursor-pointer text-left transition-all ${
                  timberType === 'RAW_LOG'
                    ? 'border-emerald-800 bg-emerald-50/50 text-emerald-950 shadow-xs'
                    : 'border-stone-200 hover:border-stone-300 text-stone-700 bg-white'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    timberType === 'RAW_LOG'
                      ? 'bg-emerald-800 text-white'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  <Cylinder className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm">Raw Wood Log (തടിത്തടി)</div>
                  <div className="text-xs text-stone-500">Girth / Diameter × Length</div>
                </div>
              </button>
            </div>
          </CardContent>
        </Card>

        {/* 2. Wood Species & Dimensions */}
        <Card className="border-stone-300 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50">
            <CardTitle className="text-sm font-bold text-stone-900">
              2. Wood Variety & Physical Dimensions
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            {/* Wood Type Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1.5">
                  Wood Variety (തടി ഇനം)
                </label>
                <select
                  value={woodTypeSelect}
                  onChange={(e) => setWoodTypeSelect(e.target.value)}
                  className="w-full h-11 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-emerald-700 focus:outline-none font-medium"
                >
                  {COMMON_WOOD_TYPES.map((wt) => (
                    <option key={wt} value={wt}>
                      {wt}
                    </option>
                  ))}
                </select>
              </div>

              {woodTypeSelect === 'Other' && (
                <Input
                  label="Custom Wood Variety Name"
                  type="text"
                  placeholder="e.g. Chadachi, Maruthu"
                  value={customWoodType}
                  onChange={(e) => setCustomWoodType(e.target.value)}
                  required
                />
              )}

              <Input
                label="Storage Location / Shed"
                type="text"
                placeholder="e.g. Shed A, Yard East"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            {/* Dimensional Inputs */}
            {timberType === 'CUT_TIMBER' ? (
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
                <div className="text-xs font-bold text-stone-700 uppercase tracking-wider">
                  Cut Timber Dimensions
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input
                    label="Thickness (Inches)"
                    type="number"
                    step="any"
                    min="0.1"
                    value={thickness}
                    onChange={(e) => setThickness(e.target.value)}
                    required
                  />
                  <Input
                    label="Width (Inches)"
                    type="number"
                    step="any"
                    min="0.1"
                    value={width}
                    onChange={(e) => setWidth(e.target.value)}
                    required
                  />
                  <Input
                    label="Length (Feet)"
                    type="number"
                    step="any"
                    min="0.5"
                    value={length}
                    onChange={(e) => setLength(e.target.value)}
                    required
                  />
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
                <div className="text-xs font-bold text-stone-700 uppercase tracking-wider">
                  Raw Log Dimensions
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-stone-600">
                      <span className="font-semibold">Cross Section</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setDimensionType('GIRTH')}
                          className={`font-semibold cursor-pointer ${
                            dimensionType === 'GIRTH' ? 'text-emerald-800 underline' : 'text-stone-400'
                          }`}
                        >
                          Girth (ചുറ്റളവ്)
                        </button>
                        <span>|</span>
                        <button
                          type="button"
                          onClick={() => setDimensionType('DIAMETER')}
                          className={`font-semibold cursor-pointer ${
                            dimensionType === 'DIAMETER' ? 'text-emerald-800 underline' : 'text-stone-400'
                          }`}
                        >
                          Diameter
                        </button>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        step="any"
                        min="0.5"
                        value={dimensionValue}
                        onChange={(e) => setDimensionValue(e.target.value)}
                        className="flex-1"
                        required
                      />
                      <select
                        value={dimensionUnit}
                        onChange={(e) => setDimensionUnit(e.target.value as 'INCHES' | 'CM')}
                        className="h-11 rounded-lg border border-stone-300 bg-white px-2 text-xs font-semibold text-stone-700"
                      >
                        <option value="INCHES">Inches (″)</option>
                        <option value="CM">CM</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-stone-600">Log Length</div>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        step="any"
                        min="0.5"
                        value={logLength}
                        onChange={(e) => setLogLength(e.target.value)}
                        className="flex-1"
                        required
                      />
                      <select
                        value={logLengthUnit}
                        onChange={(e) => setLogLengthUnit(e.target.value as 'FEET' | 'METERS')}
                        className="h-11 rounded-lg border border-stone-300 bg-white px-2 text-xs font-semibold text-stone-700"
                      >
                        <option value="FEET">Feet (′)</option>
                        <option value="METERS">Meters</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Calculated Volume Preview Strip */}
            <div className="p-3.5 bg-emerald-950 text-amber-100 rounded-xl flex items-center justify-between shadow-inner">
              <div className="flex items-center gap-2 text-xs">
                <Info className="w-4 h-4 text-emerald-400" />
                <span>Computed Single Unit Volume:</span>
              </div>
              <div className="text-base font-extrabold text-white font-mono">
                {formatVolume(volumeCalculation.unitVolume, volumeCalculation.unit)}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 3. Stock Quantity & Pricing */}
        <Card className="border-stone-300 shadow-sm bg-white">
          <CardHeader className="pb-3 border-b border-stone-100 bg-stone-50/50">
            <CardTitle className="text-sm font-bold text-stone-900">
              3. Inventory Stock & Selling Rate
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Initial Quantity (Pieces/Logs)"
                type="number"
                min="0"
                step="1"
                value={initialQuantity}
                onChange={(e) => setInitialQuantity(e.target.value)}
                required
              />

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1.5">
                  Selling Rate Unit
                </label>
                <select
                  value={rateUnit}
                  onChange={(e) => setRateUnit(e.target.value as RateUnit)}
                  className="w-full h-11 rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-900 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="PER_CFT">₹ / CFT (Cubic Feet)</option>
                  <option value="PER_PIECE">₹ / Piece (Fixed per item)</option>
                  {timberType === 'RAW_LOG' && <option value="PER_CBM">₹ / CBM (m³)</option>}
                </select>
              </div>

              <Input
                label={`Selling Rate (₹ ${rateUnit === 'PER_CFT' ? 'per CFT' : rateUnit === 'PER_PIECE' ? 'per Piece' : 'per m³'})`}
                type="number"
                step="any"
                min="1"
                value={defaultSellingRate}
                onChange={(e) => setDefaultSellingRate(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <Input
                label="Item Code / SKU"
                type="text"
                value={itemCode}
                onChange={(e) => setItemCodeOverride(e.target.value)}
                helperText={itemCodeOverride !== null ? 'Custom code retained when dimensions change.' : 'Generated from wood and dimensions.'}
                required
              />
              {itemCodeOverride !== null && (
                <button type="button" onClick={() => setItemCodeOverride(null)} className="self-center text-sm text-emerald-800 underline">
                  Regenerate SKU
                </button>
              )}

              <Input
                label="Purchase Cost (Optional)"
                type="number"
                step="any"
                min="0"
                placeholder="Optional"
                value={purchaseCost}
                onChange={(e) => setPurchaseCost(e.target.value)}
                helperText="Optional cost per piece / unit"
              />

              <Input
                label="Low Stock Alert Threshold"
                type="number"
                min="1"
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                helperText="Warn when quantity falls below"
              />
            </div>

            {/* Total Batch Volume Summary */}
            <div className="p-3 bg-stone-100 rounded-xl border border-stone-200 flex items-center justify-between text-xs">
              <span className="text-stone-600 font-medium">
                Total Intake Volume ({initialQuantity || 0} pieces):
              </span>
              <span className="font-bold text-stone-900 font-mono text-sm">
                {formatVolume(volumeCalculation.totalVolume, volumeCalculation.unit)}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link href="/inventory">
            <Button type="button" variant="outline" disabled={isLoading}>
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            variant="default"
            isLoading={isLoading}
            className="h-11 px-6 font-semibold"
          >
            <PlusCircle className="w-4 h-4 mr-2" />
            Save & Add to Stock
          </Button>
        </div>
      </form>
    </div>
  );
}
