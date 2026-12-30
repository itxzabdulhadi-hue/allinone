import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireAdmin } from '@/lib/auth';
import { mutateDb, readDb } from '@/lib/db';
import { isSafeHexColor, sanitizeSubdomain, sanitizeUrl } from '@/lib/security';
import type { TemplateKind, TemplateRecord } from '@/lib/types';

export const dynamic = 'force-dynamic';

const VALID_KINDS = new Set<TemplateKind>(['builtin', 'preset', 'custom_html']);
const VALID_BASES = new Set(['dijla', 'minimal', 'noir', 'atelier']);

export async function GET() {
  const { error } = requireAdmin();
  if (error) return error;

  const db = readDb();
  const usageCounts = new Map<string, number>();
  for (const s of db.stores) {
    usageCounts.set(s.template, (usageCounts.get(s.template) || 0) + 1);
  }

  const templates = db.templates.map((t) => ({
    ...t,
    storesUsing: usageCounts.get(t.id) || 0,
  }));

  return NextResponse.json({ templates });
}

export async function POST(req: Request) {
  const { error } = requireAdmin();
  if (error) return error;

  try {
    const body = await req.json();
    const name = String(body.name || '').trim().slice(0, 60);
    if (name.length < 2) {
      return NextResponse.json({ error: 'Template name is required (at least 2 characters).' }, { status: 400 });
    }

    const db = readDb();
    let id = sanitizeSubdomain(String(body.id || name)).slice(0, 32);
    if (id.length < 2) id = `tpl-${crypto.randomBytes(3).toString('hex')}`;
    if (db.templates.some((t) => t.id === id)) {
      id = `${id}-${crypto.randomBytes(2).toString('hex')}`;
    }

    const kind: TemplateKind = VALID_KINDS.has(body.kind)
      ? (body.kind as TemplateKind)
      : body.htmlContent
        ? 'custom_html'
        : 'preset';

    const baseTemplate = VALID_BASES.has(body.baseTemplate)
      ? (body.baseTemplate as 'dijla' | 'minimal' | 'noir' | 'atelier')
      : 'dijla';

    const htmlContent = kind === 'custom_html' ? String(body.htmlContent || '').slice(0, 200000) : undefined;
    if (kind === 'custom_html' && !htmlContent?.trim()) {
      return NextResponse.json(
        { error: 'Please paste or upload HTML content for a custom HTML template.' },
        { status: 400 }
      );
    }

    const featuresRaw = Array.isArray(body.features)
      ? body.features
      : typeof body.features === 'string'
        ? body.features.split('\n').map((s: string) => s.trim()).filter(Boolean)
        : [];
    const features = featuresRaw.map((f: unknown) => String(f).trim().slice(0, 80)).filter(Boolean).slice(0, 12);

    const now = new Date().toISOString();
    const record: TemplateRecord = {
      id,
      name,
      badge: String(body.badge || (kind === 'custom_html' ? 'CUSTOM' : 'PRESET')).trim().slice(0, 20).toUpperCase(),
      tagline: String(body.tagline || 'Custom template uploaded by Devzard Admin').trim().slice(0, 140),
      description: String(body.description || 'Ready-to-use e-commerce template for Devzard merchants.').trim().slice(0, 600),
      features: features.length > 0 ? features : ['Responsive layout', 'Dynamic store branding', 'Product showcase'],
      kind,
      baseTemplate,
      defaultThemeMode: body.defaultThemeMode === 'dark' ? 'dark' : 'light',
      defaultThemeColor: isSafeHexColor(body.defaultThemeColor, '#18181b'),
      defaultAccentColor: isSafeHexColor(body.defaultAccentColor, '#0ea5e9'),
      defaultFontStyle:
        body.defaultFontStyle === 'serif' || body.defaultFontStyle === 'mono' ? body.defaultFontStyle : 'sans',
      previewGradient: String(body.previewGradient || 'from-black via-zinc-900 to-sky-900').trim(),
      previewImage: sanitizeUrl(String(body.previewImage || '')),
      htmlContent,
      isFlagship: Boolean(body.isFlagship),
      isBuiltIn: false,
      isHidden: Boolean(body.isHidden),
      author: String(body.author || 'Devzard Admin').trim().slice(0, 50),
      version: String(body.version || '1.0.0').trim().slice(0, 20),
      createdAt: now,
      updatedAt: now,
    };

    await mutateDb((d) => {
      d.templates.push(record);
    });

    return NextResponse.json({ template: record }, { status: 201 });
  } catch (err) {
    console.error('Create template error:', err);
    return NextResponse.json({ error: 'Failed to upload template.' }, { status: 500 });
  }
}
