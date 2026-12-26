import { publicErrorMessage, apiErrorStatus } from '@/lib/apiErrors';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { createSale, getSales } from '@/services/salesService';
import { CreateSaleSchema } from '@/validators/sale.schema';

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customerId') || undefined;
    const paymentStatus =
      (searchParams.get('paymentStatus') as 'PAID' | 'PARTIALLY_PAID' | 'UNPAID') || undefined;
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;
    const search = searchParams.get('search') || undefined;

    const sales = await getSales({
      customerId,
      paymentStatus,
      startDate,
      endDate,
      search,
    });

    return NextResponse.json({ success: true, sales });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicErrorMessage(error, 'Failed to fetch sales') },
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
    const parseResult = CreateSaleSchema.safeParse(body);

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

    const sale = await createSale(parseResult.data, session.userId, request.headers.get('Idempotency-Key'));

    return NextResponse.json(
      {
        success: true,
        message: 'Sale completed and invoice created successfully',
        sale,
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicErrorMessage(error, 'Failed to complete sale') },
      { status: apiErrorStatus(error) }
    );
  }
}
