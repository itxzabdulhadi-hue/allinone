import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'devzard.online').toLowerCase();

export function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  const pathname = url.pathname;

  // Never rewrite API routes, Next internals, or static assets
  if (
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const hostHeader = (req.headers.get('host') || '').toLowerCase();
  const hostWithoutPort = hostHeader.split(':')[0];

  let subdomain: string | null = null;

  if (hostWithoutPort.endsWith(`.${ROOT_DOMAIN}`)) {
    subdomain = hostWithoutPort.slice(0, -(ROOT_DOMAIN.length + 1));
  } else if (hostWithoutPort.endsWith('.localhost')) {
    subdomain = hostWithoutPort.slice(0, -'.localhost'.length);
  }

  if (subdomain && subdomain !== 'www' && subdomain !== 'app' && !subdomain.includes('.')) {
    // Allow merchant/admin links on subdomain to go back to root domain or stay routed
    if (pathname === '/' || !pathname.startsWith('/store/')) {
      url.pathname = `/store/${subdomain}${pathname === '/' ? '' : pathname}`;
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
