import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { getOutstandingDues } from '@/services/paymentService';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const duesData = await getOutstandingDues();
    return NextResponse.json({ success: true, ...duesData });
  } catch (error: any) {
    console.error('Outstanding dues GET error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch outstanding dues' },
      { status: 500 }
    );
  }
}
