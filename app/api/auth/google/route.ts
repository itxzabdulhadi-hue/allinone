import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getGoogleOAuthConfig } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const cfg = getGoogleOAuthConfig(new URL(req.url).origin);

  if (!cfg.configured) {
    const loginUrl = new URL('/login?error=google_not_configured', req.url);
    return NextResponse.redirect(loginUrl);
  }

  const state = crypto.randomBytes(16).toString('hex');

  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });

  const res = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  res.cookies.set('devzard_oauth_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true' || cfg.baseUrl.startsWith('https://'),
    path: '/',
    maxAge: 600,
  });
  return res;
}
