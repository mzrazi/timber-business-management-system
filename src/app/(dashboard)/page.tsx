import React from 'react';
import Link from 'next/link';
import {
  Package,
  Calculator,
  ShoppingCart,
  Users,
  CreditCard,
  FileText,
  BarChart3,
  Settings,
  ArrowRight,
  PlusCircle,
  TrendingUp,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { getCurrentSession } from '@/lib/auth/session';
import { getDashboardSummary } from '@/services/reportService';
import { formatCurrency, formatVolume } from '@/lib/utils';

export default async function DashboardPage() {
  const [session, summary] = await Promise.all([
    getCurrentSession(),
    getDashboardSummary().catch(() => ({
      todayRevenue: 0,
      monthRevenue: 0,
      totalReceivables: 0,
      totalStockPieces: 0,
      totalVolumeCft: 0,
      totalVolumeCbm: 0,
      lowStockCount: 0,
      activeCustomersCount: 0,
      totalSalesCount: 0,
    })),
  ]);

  const quickActions = [
    {
      title: 'New Sale / Invoice',
      description: 'Create a sale, calculate volume & GST, generate invoice',
      href: '/sales/new',
      icon: PlusCircle,
      primary: true,
    },
    {
      title: 'Add New Stock',
      description: 'Record incoming raw logs or cut timber',
      href: '/inventory/add',
      icon: Package,
    },
    {
      title: 'Timber Calculator',
      description: 'Compute cut timber CFT or raw log volume',
      href: '/calculator',
      icon: Calculator,
    },
    {
      title: 'Record Payment',
      description: 'Record customer payment & update dues',
      href: '/payments/record',
      icon: CreditCard,
    },
  ];

  const modules = [
    { title: 'Inventory', desc: 'Stock quantities, CFT totals & adjustments', href: '/inventory', icon: Package },
    { title: 'Sales', desc: 'Sales ledger & transaction records', href: '/sales', icon: ShoppingCart },
    { title: 'Customers', desc: 'Customer accounts & ledger balance', href: '/customers', icon: Users },
    { title: 'Payments & Dues', desc: 'Outstanding dues & payment receipts', href: '/payments', icon: CreditCard },
    { title: 'Invoices', desc: 'GST invoice records & PDF printing', href: '/invoices', icon: FileText },
    { title: 'Reports', desc: 'Stock value, sales analysis & movements', href: '/reports', icon: BarChart3 },
    { title: 'Settings', desc: 'Business GSTIN, rates & bank details', href: '/settings', icon: Settings },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-900 to-stone-900 rounded-2xl p-6 sm:p-8 text-white shadow-md">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-800/80 text-amber-200 text-xs font-semibold mb-3 border border-emerald-700/50">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Business Portal Active</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome, {session?.name || 'Timber Partner'}
          </h1>
          <p className="text-stone-300 text-sm sm:text-base mt-2 leading-relaxed">
            Manage Kerala timber inventory, calculate wood volumes in CFT, generate GST tax invoices, and track customer receivables.
          </p>
        </div>
      </div>

      {/* Live Business KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Sales */}
        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Today&apos;s Revenue
              </p>
              <h3 className="text-2xl font-bold text-stone-900 mt-1">
                {formatCurrency(summary.todayRevenue)}
              </h3>
              <p className="text-[10px] text-stone-400 mt-0.5">Billed today</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <ShoppingCart className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* This Month's Revenue */}
        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Month&apos;s Invoiced
              </p>
              <h3 className="text-2xl font-bold text-emerald-800 mt-1">
                {formatCurrency(summary.monthRevenue)}
              </h3>
              <p className="text-[10px] text-stone-400 mt-0.5">Current month sales</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* Outstanding Dues */}
        <Card className="bg-white border-amber-300 bg-amber-50/40">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider">
                Customer Dues
              </p>
              <h3 className="text-2xl font-black text-red-700 mt-1">
                {formatCurrency(summary.totalReceivables)}
              </h3>
              <p className="text-[10px] text-amber-900 mt-0.5">Pending receivables</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-200/80 text-amber-900 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        {/* Timber Stock Volume */}
        <Card className="bg-white border-stone-200">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Yard Timber Stock
              </p>
              <h3 className="text-2xl font-bold text-stone-900 mt-1">
                {summary.totalStockPieces} <span className="text-xs font-normal text-stone-500">pcs</span>
              </h3>
              <p className="text-[10px] text-stone-400 mt-0.5">
                {formatVolume(summary.totalVolumeCft, 'CFT')} · {formatVolume(summary.totalVolumeCbm, 'CBM')}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-800 flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Warning if any */}
      {summary.lowStockCount > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong className="font-bold">{summary.lowStockCount} wood item(s)</strong> are currently at or below their low-stock threshold in the yard.
            </span>
          </div>
          <Link href="/inventory" className="font-bold underline text-amber-800 hover:text-amber-950">
            View Inventory →
          </Link>
        </div>
      )}

      {/* Quick Action Cards */}
      <div>
        <h2 className="text-lg font-bold text-stone-900 mb-4">Quick Operations</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="group block p-5 rounded-xl border border-stone-200 bg-white hover:border-emerald-700 hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      action.primary
                        ? 'bg-emerald-800 text-amber-100'
                        : 'bg-stone-100 text-stone-700 group-hover:bg-emerald-100 group-hover:text-emerald-800'
                    } transition-colors`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition-all" />
                </div>
                <h3 className="font-semibold text-stone-900 text-base">{action.title}</h3>
                <p className="text-xs text-stone-500 mt-1 leading-relaxed">{action.description}</p>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Business Modules Overview */}
      <div>
        <h2 className="text-lg font-bold text-stone-900 mb-4">Business Modules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <Link key={m.href} href={m.href} className="group block">
                <Card className="hover:border-stone-400 hover:shadow-sm transition-all h-full">
                  <CardHeader className="p-5 pb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-md bg-stone-100 text-stone-700 flex items-center justify-center group-hover:bg-emerald-800 group-hover:text-white transition-colors">
                        <Icon className="w-4 h-4" />
                      </div>
                      <CardTitle className="text-base font-semibold text-stone-900">
                        {m.title}
                      </CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="p-5 pt-2">
                    <CardDescription className="text-xs text-stone-500">
                      {m.desc}
                    </CardDescription>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
