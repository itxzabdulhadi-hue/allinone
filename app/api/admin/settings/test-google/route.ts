import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { getGoogleOAuthConfig } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const { error } = requireAdmin();
  if (error) return error;

  const cfg = getGoogleOAuthConfig(new URL(req.url).origin);
  const checks = [
    {
      label: 'Google OAuth Toggle',
      ok: cfg.enabled,
      detail: cfg.enabled ? 'Enabled in Platform Setup.' : 'Currently turned OFF.',
    },
    {
      label: 'Google Client ID',
      ok: cfg.clientId.length > 10,
      detail:
        cfg.clientId.length > 10
          ? cfg.clientId.endsWith('.apps.googleusercontent.com')
            ? 'Valid Google OAuth client ID format.'
            : 'Provided, though Google client IDs normally end with .apps.googleusercontent.com.'
          : 'Missing Client ID.',
    },
    {
      label: 'Google Client Secret',
      ok: cfg.clientSecret.length > 6,
      detail: cfg.clientSecret.length > 6 ? 'Secret saved securely on server.' : 'Missing Client Secret.',
    },
    {
      label: 'Authorized Redirect URI',
      ok: /^https?:\/\/.+\/api\/auth\/google\/callback$/.test(cfg.redirectUri),
      detail: `Register exact URI in Google Cloud Console: ${cfg.redirectUri}`,
    },
  ];

  const ok = checks.every((c) => c.ok);
  return NextResponse.json({
    ok,
    redirectUri: cfg.redirectUri,
    checks,
  });
}
