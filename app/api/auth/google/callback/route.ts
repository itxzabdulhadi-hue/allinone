import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { getGoogleOAuthConfig } from '@/lib/settings';
import { mutateDb, readDb } from '@/lib/db';
import { attachSessionCookie, createSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const expectedState = cookies().get('devzard_oauth_state')?.value;

  const cfg = getGoogleOAuthConfig(url.origin);

  if (!cfg.configured) {
    return NextResponse.redirect(new URL('/login?error=google_not_configured', req.url));
  }
  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(new URL('/login?error=google_invalid_state', req.url));
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: cfg.redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL('/login?error=google_token_failed', req.url));
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(new URL('/login?error=google_token_failed', req.url));
    }

    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!profileRes.ok) {
      return NextResponse.redirect(new URL('/login?error=google_profile_failed', req.url));
    }

    const profile = (await profileRes.json()) as {
      sub: string;
      email: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    const email = (profile.email || '').toLowerCase();
    if (!email) {
      return NextResponse.redirect(new URL('/login?error=google_no_email', req.url));
    }

    const db = readDb();
    let user = db.users.find((u) => u.email.toLowerCase() === email || (u.googleId && u.googleId === profile.sub));
    const now = new Date().toISOString();

    if (!user) {
      let baseUsername = (profile.name || email.split('@')[0])
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .replace(/_+/g, '_')
        .slice(0, 18);
      if (baseUsername.length < 3) baseUsername = `user_${crypto.randomBytes(2).toString('hex')}`;
      let username = baseUsername;
      if (db.users.some((u) => u.username.toLowerCase() === username)) {
        username = `${baseUsername}_${crypto.randomBytes(2).toString('hex')}`;
      }

      const created = {
        id: `user-${crypto.randomUUID()}`,
        username,
        email,
        passwordHash: '',
        salt: '',
        authProvider: 'google' as const,
        googleId: profile.sub,
        avatarUrl: profile.picture || '',
        bio: '',
        role: 'user' as const,
        isMerchant: false,
        isSuspended: false,
        createdAt: now,
        updatedAt: now,
      };
      await mutateDb((d) => {
        d.users.push(created);
      });
      user = created;
    } else if (user.isSuspended) {
      return NextResponse.redirect(new URL('/login?error=account_suspended', req.url));
    } else if (!user.googleId || (!user.avatarUrl && profile.picture)) {
      const targetId = user.id;
      await mutateDb((d) => {
        const u = d.users.find((x) => x.id === targetId);
        if (u) {
          u.googleId = profile.sub;
          if (!u.avatarUrl && profile.picture) u.avatarUrl = profile.picture;
          u.updatedAt = now;
        }
      });
    }

    const token = await createSession(user.id);
    const res = NextResponse.redirect(new URL('/account', req.url));
    attachSessionCookie(res, token);
    res.cookies.set('devzard_oauth_state', '', { maxAge: 0, path: '/' });
    return res;
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    return NextResponse.redirect(new URL('/login?error=google_error', req.url));
  }
}
