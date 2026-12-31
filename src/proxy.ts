import { type NextRequest, NextResponse } from 'next/server';

/** Runs before every page, also before one that was built in advance: what depends on APP_ENV cannot be decided in a page. */
export function proxy(request: NextRequest) {
  const production = process.env['APP_ENV'] === 'production';
  // The design preview has invented data. In production an address without a page answers in its place: the 404 page.
  if (production && request.nextUrl.pathname.startsWith('/thiet-ke')) {
    return NextResponse.rewrite(new URL('/khong-co-trang-nay', request.url));
  }
  const response = NextResponse.next();
  if (!production) response.headers.set('x-robots-tag', 'noindex, nofollow');
  return response;
}

export const config = { matcher: '/((?!_next/static/|healthz$|readyz$|icon.svg$).*)' };
