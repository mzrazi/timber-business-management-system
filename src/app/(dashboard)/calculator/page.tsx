'use client';

import React, { useState } from 'react';
import { CutTimberCalculator } from '@/components/calculator/CutTimberCalculator';
import { RawLogCalculator } from '@/components/calculator/RawLogCalculator';
import { Box, Cylinder, HelpCircle, FileCheck } from 'lucide-react';

export default function CalculatorPage() {
  const [activeTab, setActiveTab] = useState<'CUT_TIMBER' | 'RAW_LOG'>('CUT_TIMBER');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
            Timber Volume & Price Calculator
          </h1>
          <p className="text-sm text-stone-600">
            Dedicated calculation tool for Cut Sawn Timber (CFT) and Round Wood Logs (Hoppus CFT / m³)
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex bg-stone-200 p-1 rounded-xl w-full sm:w-auto border border-stone-300">
          <button
            type="button"
            onClick={() => setActiveTab('CUT_TIMBER')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'CUT_TIMBER'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            <Box className="w-4 h-4" />
            <span>Cut Timber (CFT)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('RAW_LOG')}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'RAW_LOG'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            <Cylinder className="w-4 h-4" />
            <span>Raw Logs (തടിത്തടി)</span>
          </button>
        </div>
      </div>

      {/* Active Calculator Component */}
      <div>
        {activeTab === 'CUT_TIMBER' ? <CutTimberCalculator /> : <RawLogCalculator />}
      </div>

      {/* Kerala Timber Yard Reference & Equivalents */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 text-amber-900 text-xs space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-amber-950 text-sm">
            <FileCheck className="w-4 h-4 text-emerald-800" />
            <span>Market Conversion Constants</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-amber-900/90 leading-relaxed">
            <li><strong>1 Cubic Meter (m³)</strong> = 35.315 Cubic Feet (CFT)</li>
            <li><strong>1 Running Foot</strong> = 12 Inches</li>
            <li><strong>Cut Timber Constant</strong> = 144 (when T & W in inches, Length in feet)</li>
            <li><strong>Hoppus Divisor</strong> = 2304 (equivalent to $(G/4)^2 \times L / 144$)</li>
          </ul>
        </div>

        <div className="p-4 rounded-xl bg-stone-100 border border-stone-200 text-stone-700 text-xs space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-stone-900 text-sm">
            <HelpCircle className="w-4 h-4 text-stone-600" />
            <span>Calculator for Wood Equivalence</span>
          </div>
          <p className="leading-relaxed text-stone-600">
            This module provides the exact mathematical functions used in timber calculation software. Formulas are isolated in decoupled services to allow instant custom modifications if your sawmill uses custom allowances.
          </p>
        </div>
      </div>
    </div>
  );
}
