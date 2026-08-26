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
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { getCurrentSession } from '@/lib/auth/session';

export default async function DashboardPage() {
  const session = await getCurrentSession();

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
            Welcome, {session?.name || 'Partner'}
          </h1>
          <p className="text-stone-300 text-sm sm:text-base mt-2 leading-relaxed">
            Manage your Kerala timber inventory, track cut timber & log volumes, generate GST invoices, and maintain customer payment ledgers.
          </p>
        </div>
      </div>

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
