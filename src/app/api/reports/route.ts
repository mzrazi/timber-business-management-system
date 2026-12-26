import { publicErrorMessage } from '@/lib/apiErrors';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import {
  getInventoryReport,
  getSalesReport,
  getPaymentsReport,
  getStockMovementReport,
  getDashboardSummary,
} from '@/services/reportService';

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'dashboard';
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;

    switch (type) {
      case 'inventory': {
        const data = await getInventoryReport();
        return NextResponse.json({ success: true, data });
      }
      case 'sales': {
        const data = await getSalesReport(startDate, endDate);
        return NextResponse.json({ success: true, data });
      }
      case 'payments': {
        const data = await getPaymentsReport(startDate, endDate);
        return NextResponse.json({ success: true, data });
      }
      case 'movement': {
        const data = await getStockMovementReport(startDate, endDate);
        return NextResponse.json({ success: true, data });
      }
      case 'dashboard':
      default: {
        const data = await getDashboardSummary();
        return NextResponse.json({ success: true, data });
      }
    }
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicErrorMessage(error, 'Failed to generate report') },
      { status: 500 }
    );
  }
}
