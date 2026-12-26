import { publicErrorMessage } from '@/lib/apiErrors';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { createInventoryItem, getInventoryItems } from '@/services/inventoryService';
import { CreateInventoryItemSchema } from '@/validators/inventory.schema';

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || undefined;
    const timberType = (searchParams.get('timberType') as 'CUT_TIMBER' | 'RAW_LOG') || undefined;
    const woodType = searchParams.get('woodType') || undefined;
    const lowStockOnly = searchParams.get('lowStockOnly') === 'true';

    const items = await getInventoryItems({
      search,
      timberType,
      woodType,
      lowStockOnly,
    });

    return NextResponse.json({ success: true, items });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicErrorMessage(error, 'Failed to fetch inventory') },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const parseResult = CreateInventoryItemSchema.safeParse(body);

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

    const result = await createInventoryItem(parseResult.data, session.userId);

    return NextResponse.json(
      {
        success: true,
        message: 'Inventory item created successfully',
        item: result.item,
        transaction: result.transaction,
      },
      { status: 201 }
    );
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      return NextResponse.json(
        { success: false, error: 'An inventory item with this item code already exists.' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { success: false, error: publicErrorMessage(error, 'Failed to create inventory item') },
      { status: 500 }
    );
  }
}
