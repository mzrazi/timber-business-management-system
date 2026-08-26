import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth/session';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ user: null }, { status: 401 });
    }
    return NextResponse.json({ user: session });
  } catch (error: any) {
    console.error('Session check error:', error);
    return NextResponse.json({ user: null, error: error.message }, { status: 500 });
  }
}
