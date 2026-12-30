import type { PlatformSettings } from './types';
import { APP_URL, ROOT_DOMAIN } from './constants';
import { readDb } from './db';

export function getDefaultSettings(): PlatformSettings {
  return {
    siteName: 'Devzard',
    rootDomain: ROOT_DOMAIN || 'devzard.online',
    publicAppUrl: process.env.NEXT_PUBLIC_APP_URL || APP_URL || 'http://localhost:3000',
    defaultCurrency: 'Rs.',
    supportEmail: process.env.ADMIN_EMAIL || 'admin@devzard.online',
    registrationEnabled: true,
    allowMerchants: true,
    defaultAdsOnNewStores: true,
    maintenanceMode: false,
    maintenanceMessage: 'Devzard is undergoing scheduled maintenance. Please check back shortly.',
    globalBannerEnabled: false,
    globalBannerText: '',
    googleOAuthEnabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    googleClientId: process.env.GOOGLE_CLIENT_ID || '',
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    smtpEnabled: false,
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: Number(process.env.SMTP_PORT) || 587,
    smtpSecure: process.env.SMTP_SECURE === 'true',
    smtpUser: process.env.SMTP_USER || '',
    smtpPassword: process.env.SMTP_PASSWORD || '',
    smtpFromEmail: process.env.SMTP_FROM_EMAIL || '',
    smtpFromName: process.env.SMTP_FROM_NAME || 'Devzard',
  };
}

/**
 * Returns effective platform settings merged from DB (set via Admin Panel)
 * with environment variable fallbacks.
 */
export function getEffectiveSettings(): PlatformSettings {
  const defaults = getDefaultSettings();
  try {
    const db = readDb();
    const s = db.settings;
    if (!s) return defaults;
    return {
      ...defaults,
      ...s,
      googleClientId: (s.googleClientId || defaults.googleClientId || '').trim(),
      googleClientSecret: (s.googleClientSecret || defaults.googleClientSecret || '').trim(),
      smtpPassword: s.smtpPassword || defaults.smtpPassword || '',
    };
  } catch {
    return defaults;
  }
}

export function getGoogleOAuthConfig(fallbackOrigin?: string) {
  const s = getEffectiveSettings();
  const baseUrl = (s.publicAppUrl || fallbackOrigin || 'http://localhost:3000').replace(/\/$/, '');
  const redirectUri = `${baseUrl}/api/auth/google/callback`;
  const configured = Boolean(s.googleOAuthEnabled && s.googleClientId && s.googleClientSecret);
  return {
    configured,
    enabled: s.googleOAuthEnabled,
    clientId: s.googleClientId,
    clientSecret: s.googleClientSecret,
    redirectUri,
    baseUrl,
  };
}

export function getPublicPlatformConfig() {
  const s = getEffectiveSettings();
  return {
    siteName: s.siteName || 'Devzard',
    rootDomain: s.rootDomain || ROOT_DOMAIN || 'devzard.online',
    defaultCurrency: s.defaultCurrency || 'Rs.',
    registrationEnabled: Boolean(s.registrationEnabled),
    allowMerchants: Boolean(s.allowMerchants),
    maintenanceMode: Boolean(s.maintenanceMode),
    maintenanceMessage: s.maintenanceMessage || '',
    globalBannerEnabled: Boolean(s.globalBannerEnabled && s.globalBannerText.trim()),
    globalBannerText: s.globalBannerText || '',
    googleEnabled: Boolean(s.googleOAuthEnabled && s.googleClientId && s.googleClientSecret),
  };
}

export function getAdminSettingsView() {
  const s = getEffectiveSettings();
  const db = readDb();
  const baseUrl = (s.publicAppUrl || 'http://localhost:3000').replace(/\/$/, '');
  return {
    settings: {
      ...s,
      // Never return plaintext secrets back to client
      googleClientSecret: '',
      smtpPassword: '',
      hasGoogleClientSecret: Boolean(s.googleClientSecret),
      googleClientSecretPreview: s.googleClientSecret
        ? `••••${s.googleClientSecret.slice(-4)}`
        : '',
      hasSmtpPassword: Boolean(s.smtpPassword),
      smtpPasswordPreview: s.smtpPassword ? `••••${s.smtpPassword.slice(-4)}` : '',
    },
    computed: {
      googleConfigured: Boolean(s.googleOAuthEnabled && s.googleClientId && s.googleClientSecret),
      googleRedirectUri: `${baseUrl}/api/auth/google/callback`,
      googleJavaScriptOrigin: baseUrl,
      googleSource: db.settings?.googleClientId
        ? 'admin_panel'
        : process.env.GOOGLE_CLIENT_ID
        ? 'env'
        : 'none',
      smtpConfigured: Boolean(s.smtpEnabled && s.smtpHost && s.smtpUser && s.smtpPassword),
      totalUsers: db.users.length,
      totalStores: db.stores.length,
      totalTemplates: db.templates.length,
      activeTemplates: db.templates.filter((t) => !t.isHidden).length,
      nodeVersion: process.version,
      storageMode: 'Local JSON DB (./data/devzard.json)',
    },
  };
}
