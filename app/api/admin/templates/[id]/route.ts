import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { mutateDb } from '@/lib/db';
import { isSafeHexColor, sanitizeUrl } from '@/lib/security';

const VALID_BASES = new Set(['dijla', 'minimal', 'noir', 'atelier']);

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const { error } = requireAdmin();
  if (error) return error;

  try {
    const body = await req.json();
    const updated = await mutateDb((d) => {
      const target = d.templates.find((t) => t.id === params.id);
      if (!target) return null;

      if (body.name !== undefined) target.name = String(body.name).trim().slice(0, 60) || target.name;
      if (body.badge !== undefined) target.badge = String(body.badge).trim().slice(0, 20).toUpperCase();
      if (body.tagline !== undefined) target.tagline = String(body.tagline).trim().slice(0, 140);
      if (body.description !== undefined) target.description = String(body.description).trim().slice(0, 600);
      if (typeof body.isHidden === 'boolean') target.isHidden = body.isHidden;
      if (typeof body.isFlagship === 'boolean') target.isFlagship = body.isFlagship;
      if (VALID_BASES.has(body.baseTemplate)) {
        target.baseTemplate = body.baseTemplate as 'dijla' | 'minimal' | 'noir' | 'atelier';
      }
      if (body.defaultThemeMode === 'light' || body.defaultThemeMode === 'dark') {
        target.defaultThemeMode = body.defaultThemeMode;
      }
      if (body.defaultThemeColor !== undefined) {
        target.defaultThemeColor = isSafeHexColor(body.defaultThemeColor, target.defaultThemeColor);
      }
      if (body.defaultAccentColor !== undefined) {
        target.defaultAccentColor = isSafeHexColor(body.defaultAccentColor, target.defaultAccentColor);
      }
      if (body.defaultFontStyle === 'sans' || body.defaultFontStyle === 'serif' || body.defaultFontStyle === 'mono') {
        target.defaultFontStyle = body.defaultFontStyle;
      }
      if (body.previewImage !== undefined) target.previewImage = sanitizeUrl(String(body.previewImage));
      if (body.previewGradient !== undefined) target.previewGradient = String(body.previewGradient).trim();
      if (body.htmlContent !== undefined && target.kind === 'custom_html') {
        target.htmlContent = String(body.htmlContent).slice(0, 200000);
      }
      if (Array.isArray(body.features)) {
        target.features = body.features.map((f: unknown) => String(f).trim()).filter(Boolean).slice(0, 12);
      }
      if (body.author !== undefined) target.author = String(body.author).trim().slice(0, 50);
      if (body.version !== undefined) target.version = String(body.version).trim().slice(0, 20);
      target.updatedAt = new Date().toISOString();
      return target;
    });

    if (!updated) return NextResponse.json({ error: 'Template not found.' }, { status: 404 });
    return NextResponse.json({ template: updated });
  } catch (err) {
    console.error('Update template error:', err);
    return NextResponse.json({ error: 'Failed to update template.' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const { error } = requireAdmin();
  if (error) return error;

  const result = await mutateDb((d) => {
    const idx = d.templates.findIndex((t) => t.id === params.id);
    if (idx < 0) return { notFound: true };
    const target = d.templates[idx];
    if (target.id === 'dijla') {
      return { blocked: 'The core Dijla Fresh Market flagship template cannot be deleted — you can hide it instead.' };
    }
    // Reassign any stores using this removed template back to 'dijla' safely
    for (const s of d.stores) {
      if (s.template === target.id) s.template = 'dijla';
    }
    d.templates.splice(idx, 1);
    return { ok: true };
  });

  if ('notFound' in result) return NextResponse.json({ error: 'Template not found.' }, { status: 404 });
  if ('blocked' in result) return NextResponse.json({ error: result.blocked }, { status: 400 });
  return NextResponse.json({ ok: true });
}
