import { type NextRequest, NextResponse } from 'next/server';

/** Runs before every page. Next.js finds the nonce in the request header and puts it on each script it writes. */
export function proxy(request: NextRequest) {
  const nonce = crypto.randomUUID();
  const development = process.env.NODE_ENV === 'development'; // `next dev` needs eval and inline styles
  const policy = [
    "default-src 'self'",
    `script-src 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ''}`,
    `style-src 'self'${development ? " 'unsafe-inline'" : ''}`,
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

  const headers = new Headers(request.headers);
  headers.set('content-security-policy', policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('content-security-policy', policy);
  if (process.env['APP_ENV'] !== 'production') response.headers.set('x-robots-tag', 'noindex, nofollow');
  return response;
}

export const config = { matcher: '/((?!_next/static/|healthz$|readyz$|icon.svg$).*)' };
