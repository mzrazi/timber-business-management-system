import { publicErrorMessage } from '@/lib/apiErrors';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { getSaleById } from '@/services/salesService';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const result = await getSaleById(id);

    if (!result || !result.sale) {
      return NextResponse.json({ success: false, error: 'Sale not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      sale: result.sale,
      payments: result.payments,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicErrorMessage(error, 'Failed to fetch sale details') },
      { status: 500 }
    );
  }
}
