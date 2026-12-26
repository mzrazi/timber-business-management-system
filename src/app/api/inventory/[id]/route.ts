import { publicErrorMessage } from '@/lib/apiErrors';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { getInventoryItemById, getItemTransactions } from '@/services/inventoryService';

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
    const item = await getInventoryItemById(id);

    if (!item) {
      return NextResponse.json({ success: false, error: 'Item not found' }, { status: 404 });
    }

    const transactions = await getItemTransactions(id);

    return NextResponse.json({ success: true, item, transactions });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicErrorMessage(error, 'Failed to fetch inventory item') },
      { status: 500 }
    );
  }
}
