import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { mutateDb } from '@/lib/db';
import { getAdminSettingsView, getEffectiveSettings } from '@/lib/settings';
import { isValidEmail } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { error } = requireAdmin();
  if (error) return error;
  return NextResponse.json(getAdminSettingsView());
}

export async function PATCH(req: Request) {
  const { error } = requireAdmin();
  if (error) return error;

  try {
    const body = await req.json();
    const current = getEffectiveSettings();

    if (body.supportEmail && !isValidEmail(String(body.supportEmail).trim())) {
      return NextResponse.json({ error: 'Support email is invalid.' }, { status: 400 });
    }
    if (body.smtpFromEmail && !isValidEmail(String(body.smtpFromEmail).trim())) {
      return NextResponse.json({ error: 'SMTP From email is invalid.' }, { status: 400 });
    }

    const cleanUrl = (val: unknown, fallback: string) => {
      const s = String(val ?? fallback).trim().replace(/\/+$/, '');
      if (!s) return fallback;
      try {
        const parsed = new URL(s);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          return parsed.origin;
        }
        return fallback;
      } catch {
        return fallback;
      }
    };

    const nextGoogleSecret = body.clearGoogleClientSecret
      ? ''
      : typeof body.googleClientSecret === 'string' && body.googleClientSecret.trim().length > 0
      ? body.googleClientSecret.trim()
      : current.googleClientSecret;

    const nextSmtpPassword = body.clearSmtpPassword
      ? ''
      : typeof body.smtpPassword === 'string' && body.smtpPassword.trim().length > 0
      ? body.smtpPassword.trim()
      : current.smtpPassword;

    const updated = {
      siteName: String(body.siteName ?? current.siteName).trim().slice(0, 40) || 'Devzard',
      rootDomain: String(body.rootDomain ?? current.rootDomain).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'devzard.online',
      publicAppUrl: cleanUrl(body.publicAppUrl, current.publicAppUrl),
      defaultCurrency: String(body.defaultCurrency ?? current.defaultCurrency).trim().slice(0, 8) || 'Rs.',
      supportEmail: String(body.supportEmail ?? current.supportEmail).trim(),
      registrationEnabled:
        typeof body.registrationEnabled === 'boolean' ? body.registrationEnabled : current.registrationEnabled,
      allowMerchants: typeof body.allowMerchants === 'boolean' ? body.allowMerchants : current.allowMerchants,
      defaultAdsOnNewStores:
        typeof body.defaultAdsOnNewStores === 'boolean' ? body.defaultAdsOnNewStores : current.defaultAdsOnNewStores,
      maintenanceMode: typeof body.maintenanceMode === 'boolean' ? body.maintenanceMode : current.maintenanceMode,
      maintenanceMessage: String(body.maintenanceMessage ?? current.maintenanceMessage).trim().slice(0, 260),
      globalBannerEnabled:
        typeof body.globalBannerEnabled === 'boolean' ? body.globalBannerEnabled : current.globalBannerEnabled,
      globalBannerText: String(body.globalBannerText ?? current.globalBannerText).trim().slice(0, 200),
      googleOAuthEnabled:
        typeof body.googleOAuthEnabled === 'boolean' ? body.googleOAuthEnabled : current.googleOAuthEnabled,
      googleClientId: String(body.googleClientId ?? current.googleClientId).trim(),
      googleClientSecret: nextGoogleSecret,
      smtpEnabled: typeof body.smtpEnabled === 'boolean' ? body.smtpEnabled : current.smtpEnabled,
      smtpHost: String(body.smtpHost ?? current.smtpHost).trim(),
      smtpPort: Math.max(1, Math.min(65535, Number(body.smtpPort ?? current.smtpPort) || 587)),
      smtpSecure: typeof body.smtpSecure === 'boolean' ? body.smtpSecure : current.smtpSecure,
      smtpUser: String(body.smtpUser ?? current.smtpUser).trim(),
      smtpPassword: nextSmtpPassword,
      smtpFromEmail: String(body.smtpFromEmail ?? current.smtpFromEmail).trim(),
      smtpFromName: String(body.smtpFromName ?? current.smtpFromName).trim().slice(0, 60) || 'Devzard',
      updatedAt: new Date().toISOString(),
    };

    await mutateDb((d) => {
      d.settings = updated;
    });

    return NextResponse.json({
      message: 'Platform settings saved and applied live!',
      ...getAdminSettingsView(),
    });
  } catch (err) {
    console.error('Admin settings PATCH error:', err);
    return NextResponse.json({ error: 'Could not save settings.' }, { status: 500 });
  }
}
