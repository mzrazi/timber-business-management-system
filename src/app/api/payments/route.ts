import { publicErrorMessage, apiErrorStatus } from '@/lib/apiErrors';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';
import { recordPayment, getPayments } from '@/services/paymentService';
import { RecordPaymentSchema } from '@/validators/payment.schema';

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customerId') || undefined;
    const saleId = searchParams.get('saleId') || undefined;
    const paymentMode = searchParams.get('paymentMode') || undefined;
    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;
    const search = searchParams.get('search') || undefined;

    const payments = await getPayments({
      customerId,
      saleId,
      paymentMode,
      startDate,
      endDate,
      search,
    });

    return NextResponse.json({ success: true, payments });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicErrorMessage(error, 'Failed to fetch payments') },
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
    const parseResult = RecordPaymentSchema.safeParse(body);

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

    const payment = await recordPayment(parseResult.data, session.userId, request.headers.get('Idempotency-Key'));

    return NextResponse.json(
      {
        success: true,
        message: 'Payment recorded successfully',
        payment,
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: publicErrorMessage(error, 'Failed to record payment') },
      { status: apiErrorStatus(error) }
    );
  }
}
