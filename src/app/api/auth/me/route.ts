import { publicErrorMessage } from '@/lib/apiErrors';
import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ user: null }, { status: 401 });
    }
    return NextResponse.json({ user: session });
  } catch (error) {
    return NextResponse.json({ user: null, error: publicErrorMessage(error, 'Session check failed') }, { status: 500 });
  }
}
