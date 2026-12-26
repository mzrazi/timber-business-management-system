import { publicErrorMessage, apiErrorStatus } from '@/lib/apiErrors';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { adjustStock } from '@/services/inventoryService';
import { StockAdjustmentSchema } from '@/validators/inventory.schema';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    const parseResult = StockAdjustmentSchema.safeParse({
      ...body,
      itemId: id,
    });

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation failed',
          details: parseResult.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await adjustStock(parseResult.data, session.userId);

    return NextResponse.json({
      success: true,
      message: 'Stock adjusted successfully',
      item: result.item,
      transaction: result.transaction,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicErrorMessage(error, 'Failed to adjust stock') },
      { status: apiErrorStatus(error) }
    );
  }
}
