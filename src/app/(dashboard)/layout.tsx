import React from 'react';
import { getCurrentSession } from '@/lib/auth/session';
import { Navbar } from '@/components/layout/Navbar';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();

  return (
    <div className="dashboard-shell min-h-screen bg-stone-50 text-stone-900 flex flex-col">
      <Navbar userName={session?.name || 'Business Owner'} />
      <main className="dashboard-content flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>
      <footer className="dashboard-footer border-t border-stone-200 bg-white py-4 text-center text-xs text-stone-500">
        Timber Inventory & Sales System • Kerala, India
      </footer>
    </div>
  );
}
