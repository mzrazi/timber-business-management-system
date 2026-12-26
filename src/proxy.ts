import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { getAuthSecret } from '@/lib/auth/secret';

async function isTokenValid(token: string): Promise<boolean> {
  try {
    await jwtVerify(token, getAuthSecret(), { algorithms: ['HS256'] });
    return true;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthRoute = pathname.startsWith('/login');
  const isPublicAsset = pathname.startsWith('/_next') || pathname.startsWith('/api/auth') ||
    pathname === '/favicon.ico' || /\.(png|jpg|svg|ico|css|js)$/.test(pathname);
  if (isPublicAsset) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const isAuthenticated = token ? await isTokenValid(token) : false;
  if (!isAuthenticated && !isAuthRoute) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const loginUrl = new URL('/login', request.url);
    if (pathname !== '/') loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }
  if (isAuthenticated && isAuthRoute) return NextResponse.redirect(new URL('/', request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
