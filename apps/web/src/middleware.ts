import { NextResponse, type NextRequest } from 'next/server';
import { refreshSession } from './lib/supabase/middleware';

const PROTECTED = ['/gallery', '/s', '/settings'];
const AUTH_ONLY = ['/login', '/signup'];

export async function middleware(request: NextRequest) {
  const { response, user } = await refreshSession(request);
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const isAuthPage = AUTH_ONLY.some((p) => pathname === p);

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  if (isAuthPage && user) {
    const url = request.nextUrl.clone();
    url.pathname = '/gallery';
    url.search = '';
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match every path except:
     *  - _next (assets)
     *  - api/stripe/webhook (signed by Stripe)
     *  - public files (favicon, og-image, …)
     */
    '/((?!_next/static|_next/image|favicon.ico|og-image.png|share|api/stripe/webhook).*)',
  ],
};
