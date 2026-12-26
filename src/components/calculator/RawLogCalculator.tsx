'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { calculateRawLogPrice, LogCalculationFormula } from '@/lib/calculations/rawLogs';
import { formatCurrency, formatVolume } from '@/lib/utils';
import { RateUnit } from '@/types';
import { Cylinder, RotateCcw, Info } from 'lucide-react';

export function RawLogCalculator() {
  const [dimensionValue, setDimensionValue] = useState<string>('48');
  const [dimensionType, setDimensionType] = useState<'GIRTH' | 'DIAMETER'>('GIRTH');
  const [dimensionUnit, setDimensionUnit] = useState<'INCHES' | 'CM'>('INCHES');
  const [length, setLength] = useState<string>('12.0');
  const [lengthUnit, setLengthUnit] = useState<'FEET' | 'METERS'>('FEET');
  const [quantity, setQuantity] = useState<string>('4');
  const [unitRate, setUnitRate] = useState<string>('2400');
  const [rateUnit, setRateUnit] = useState<RateUnit>('PER_CFT');
  const [formula, setFormula] = useState<LogCalculationFormula>('HOPPUS_QUARTER_GIRTH');

  const calculation = useMemo(() => {
    const dim = parseFloat(dimensionValue) || 0;
    const l = parseFloat(length) || 0;
    const q = parseInt(quantity, 10) || 0;
    const r = parseFloat(unitRate) || 0;

    return calculateRawLogPrice({
      dimensionValue: dim,
      dimensionType,
      dimensionUnit,
      length: l,
      lengthUnit,
      quantity: q,
      unitRate: r,
      rateUnit,
      formula,
    });
  }, [
    dimensionValue,
    dimensionType,
    dimensionUnit,
    length,
    lengthUnit,
    quantity,
    unitRate,
    rateUnit,
    formula,
  ]);

  const handleReset = () => {
    setDimensionValue('48');
    setDimensionType('GIRTH');
    setDimensionUnit('INCHES');
    setLength('12.0');
    setLengthUnit('FEET');
    setQuantity('1');
    setUnitRate('0');
    setRateUnit('PER_CFT');
    setFormula('HOPPUS_QUARTER_GIRTH');
  };

  return (
    <Card className="border-stone-300 shadow-sm bg-white">
      <CardHeader className="border-b border-stone-100 bg-stone-50/50 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-800 text-amber-100 flex items-center justify-center">
              <Cylinder className="w-4 h-4" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-stone-900">
                Raw Log Volume Calculator (ഉരുപ്പടി / തടിത്തടി)
              </CardTitle>
              <CardDescription className="text-xs text-stone-500">
                Calculate round log volume using Hoppus Quarter Girth or Metric standard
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
            {/* Calculation Method Selection */}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-stone-500 block mb-1.5">
                Formula Standard
              </label>
              <div className="grid grid-cols-2 gap-2 bg-stone-100 p-1 rounded-lg border border-stone-300">
                <button
                  type="button"
                  onClick={() => setFormula('HOPPUS_QUARTER_GIRTH')}
                  className={`text-xs font-semibold py-2 px-3 rounded cursor-pointer transition-colors text-left ${
                    formula === 'HOPPUS_QUARTER_GIRTH'
                      ? 'bg-emerald-800 text-white shadow-xs'
                      : 'text-stone-700 hover:text-stone-900'
                  }`}
                >
                  <div>Hoppus Quarter Girth (CFT)</div>
                  <div className="text-[10px] font-normal opacity-80">Commercial Indian Depot standard</div>
                </button>

                <button
                  type="button"
                  onClick={() => setFormula('METRIC_CYLINDER')}
                  className={`text-xs font-semibold py-2 px-3 rounded cursor-pointer transition-colors text-left ${
                    formula === 'METRIC_CYLINDER'
                      ? 'bg-emerald-800 text-white shadow-xs'
                      : 'text-stone-700 hover:text-stone-900'
                  }`}
                >
                  <div>Metric True Cylinder (m³)</div>
                  <div className="text-[10px] font-normal opacity-80">Forest Dept & geometric volume</div>
                </button>
              </div>
            </div>

            {/* Dimension Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-stone-600">
                  <span className="font-medium">Cross Section</span>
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
                    step="0.5"
                    min="0"
                    value={dimensionValue}
                    onChange={(e) => setDimensionValue(e.target.value)}
                    placeholder="e.g. 48"
                    className="flex-1"
                  />
                  <select
                    value={dimensionUnit}
                    onChange={(e) => setDimensionUnit(e.target.value as 'INCHES' | 'CM')}
                    className="h-11 rounded-lg border border-stone-300 bg-stone-50 px-2.5 text-xs font-semibold text-stone-700 focus:border-emerald-700 focus:outline-none"
                  >
                    <option value="INCHES">Inches (″)</option>
                    <option value="CM">CM (സെ.മീ)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-stone-600">
                  <span className="font-medium">Log Length</span>
                </div>

                <div className="flex gap-2">
                  <Input
                    type="number"
                    step="0.5"
                    min="0"
                    value={length}
                    onChange={(e) => setLength(e.target.value)}
                    placeholder="e.g. 12"
                    className="flex-1"
                  />
                  <select
                    value={lengthUnit}
                    onChange={(e) => setLengthUnit(e.target.value as 'FEET' | 'METERS')}
                    className="h-11 rounded-lg border border-stone-300 bg-stone-50 px-2.5 text-xs font-semibold text-stone-700 focus:border-emerald-700 focus:outline-none"
                  >
                    <option value="FEET">Feet (′)</option>
                    <option value="METERS">Meters (മീറ്റർ)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Quantity & Rate */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <Input
                label="Quantity (Logs)"
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="e.g. 1"
              />

              <div>
                <label className="text-sm font-medium text-stone-700 block mb-1.5">
                  Price Basis
                </label>
                <select
                  value={rateUnit}
                  onChange={(e) => setRateUnit(e.target.value as RateUnit)}
                  className="h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-800 focus:border-emerald-700 focus:outline-none"
                >
                  <option value="PER_CFT">₹ / CFT</option>
                  <option value="PER_CBM">₹ / CBM (m³)</option>
                  <option value="PER_PIECE">₹ / Log Piece</option>
                </select>
              </div>

              <Input
                label={`Rate (₹ ${rateUnit === 'PER_CFT' ? '/ CFT' : rateUnit === 'PER_CBM' ? '/ m³' : '/ piece'})`}
                type="number"
                step="any"
                min="0"
                value={unitRate}
                onChange={(e) => setUnitRate(e.target.value)}
                placeholder="e.g. 2400"
              />
            </div>

            {/* Formula Explanation */}
            <div className="p-3 bg-stone-50 rounded-lg border border-stone-200 text-stone-600 text-xs flex items-start gap-2">
              <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-stone-800">
                  {formula === 'HOPPUS_QUARTER_GIRTH' ? 'Hoppus Rule: ' : 'True Geometric Rule: '}
                </span>
                <span className="font-mono text-emerald-900">
                  {formula === 'HOPPUS_QUARTER_GIRTH'
                    ? '((Girth ÷ 4)² × Length′) ÷ 144 = Volume in CFT'
                    : 'π × (Diameter ÷ 2)² × Length = Volume in m³'}
                </span>
              </div>
            </div>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-5 bg-gradient-to-br from-stone-900 to-stone-800 text-white rounded-xl p-5 flex flex-col justify-between shadow-inner">
            <div>
              <div className="text-xs uppercase tracking-wider text-amber-200 font-semibold mb-3">
                Calculated Log Volume
              </div>

              <div className="space-y-4">
                <div>
                  <div className="text-xs text-stone-400">Total Volume in CFT</div>
                  <div className="text-3xl font-extrabold text-amber-100 tracking-tight">
                    {formatVolume(calculation.totalVolumeCft, 'CFT')}
                  </div>
                  <div className="text-xs text-stone-400 mt-0.5">
                    {calculation.unitVolumeCft.toFixed(4)} CFT per single log
                  </div>
                </div>

                <div className="border-t border-stone-700 pt-3">
                  <div className="text-xs text-stone-400">Equivalent Metric Volume (m³)</div>
                  <div className="text-xl font-bold text-stone-200">
                    {formatVolume(calculation.totalVolumeCbm, 'CBM')}
                  </div>
                  <div className="text-xs text-stone-400 mt-0.5">
                    {calculation.unitVolumeCbm.toFixed(4)} m³ per log
                  </div>
                </div>

                <div className="border-t border-stone-700 pt-3 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-stone-400">Log Count:</span>
                    <div className="text-sm font-bold text-stone-200">{calculation.quantity} logs</div>
                  </div>
                  <div>
                    <span className="text-stone-400">Applied Rate:</span>
                    <div className="text-sm font-bold text-stone-200">
                      ₹{calculation.unitRate} {calculation.rateUnit === 'PER_CFT' ? '/ CFT' : calculation.rateUnit === 'PER_CBM' ? '/ m³' : '/ log'}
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
