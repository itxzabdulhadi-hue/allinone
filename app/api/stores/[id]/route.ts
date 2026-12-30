import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { mutateDb, readDb } from '@/lib/db';
import { RESERVED_SUBDOMAINS } from '@/lib/constants';
import { isSafeHexColor, sanitizeSubdomain, sanitizeUrl, validateSubdomain } from '@/lib/security';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const { user, error } = requireAuth();
  if (error) return error;

  const db = readDb();
  const store = db.stores.find((s) => s.id === params.id);
  if (!store) {
    return NextResponse.json({ error: 'Store not found.' }, { status: 404 });
  }
  if (store.ownerId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden — only the store owner can access this dashboard.' }, { status: 403 });
  }

  const products = db.products.filter((p) => p.storeId === store.id);
  const orders = db.orders.filter((o) => o.storeId === store.id);
  return NextResponse.json({ store, products, orders });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const { user, error } = requireAuth();
  if (error) return error;

  const db = readDb();
  const store = db.stores.find((s) => s.id === params.id);
  if (!store) {
    return NextResponse.json({ error: 'Store not found.' }, { status: 404 });
  }
  if (store.ownerId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden — only the store owner can edit this store.' }, { status: 403 });
  }

  try {
    const body = await req.json();

    if (body.subdomain !== undefined) {
      const clean = sanitizeSubdomain(String(body.subdomain));
      const check = validateSubdomain(clean);
      if (!check.valid) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      if (RESERVED_SUBDOMAINS.has(clean)) {
        return NextResponse.json({ error: `"${clean}" is reserved.` }, { status: 409 });
      }
      if (db.stores.some((s) => s.id !== store.id && s.subdomain.toLowerCase() === clean)) {
        return NextResponse.json({ error: `"${clean}.devzard.online" is already taken.` }, { status: 409 });
      }
      body.subdomain = clean;
    }

    const updated = await mutateDb((d) => {
      const target = d.stores.find((s) => s.id === params.id);
      if (!target) return null;

      if (body.storeName !== undefined) target.storeName = String(body.storeName).trim().slice(0, 60) || target.storeName;
      if (body.subdomain !== undefined) target.subdomain = body.subdomain;
      if (body.tagline !== undefined) target.tagline = String(body.tagline).trim().slice(0, 140);
      if (body.description !== undefined) target.description = String(body.description).trim().slice(0, 800);
      if (body.template !== undefined) {
        const requested = String(body.template).trim();
        if (d.templates.some((t) => t.id === requested)) {
          target.template = requested;
        }
      }
      if (body.themeMode === 'light' || body.themeMode === 'dark') target.themeMode = body.themeMode;
      if (body.themeColor !== undefined) target.themeColor = isSafeHexColor(body.themeColor, target.themeColor);
      if (body.accentColor !== undefined) target.accentColor = isSafeHexColor(body.accentColor, target.accentColor);
      if (body.fontStyle === 'sans' || body.fontStyle === 'serif' || body.fontStyle === 'mono') {
        target.fontStyle = body.fontStyle;
      }
      if (body.heroTitle !== undefined) target.heroTitle = String(body.heroTitle).trim().slice(0, 100);
      if (body.heroSubtitle !== undefined) target.heroSubtitle = String(body.heroSubtitle).trim().slice(0, 260);
      if (body.heroCtaText !== undefined) target.heroCtaText = String(body.heroCtaText).trim().slice(0, 40) || 'Shop Now';
      if (body.heroImage !== undefined) target.heroImage = sanitizeUrl(String(body.heroImage));
      if (body.logoUrl !== undefined) target.logoUrl = sanitizeUrl(String(body.logoUrl));
      if (body.announcement !== undefined) target.announcement = String(body.announcement).trim().slice(0, 160);
      if (typeof body.showAnnouncement === 'boolean') target.showAnnouncement = body.showAnnouncement;
      if (body.contactEmail !== undefined) target.contactEmail = String(body.contactEmail).trim().slice(0, 100);
      if (body.contactPhone !== undefined) target.contactPhone = String(body.contactPhone).trim().slice(0, 40);
      if (body.currency !== undefined) target.currency = String(body.currency).slice(0, 6) || 'Rs.';
      if (body.category !== undefined) target.category = String(body.category).trim().slice(0, 40) || 'General';
      if (typeof body.isLive === 'boolean') target.isLive = body.isLive;

      // Admin-only store controls
      if (user.role === 'admin') {
        if (typeof body.isFeatured === 'boolean') target.isFeatured = body.isFeatured;
        if (typeof body.isSuspended === 'boolean') target.isSuspended = body.isSuspended;
        if (typeof body.isVerified === 'boolean') target.isVerified = body.isVerified;
        if (typeof body.showAds === 'boolean') target.showAds = body.showAds;
      }

      target.updatedAt = new Date().toISOString();
      return target;
    });

    return NextResponse.json({ store: updated });
  } catch (err) {
    console.error('Update store error:', err);
    return NextResponse.json({ error: 'Failed to save store changes.' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const { user, error } = requireAuth();
  if (error) return error;

  const db = readDb();
  const store = db.stores.find((s) => s.id === params.id);
  if (!store) {
    return NextResponse.json({ error: 'Store not found.' }, { status: 404 });
  }
  if (store.ownerId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  await mutateDb((d) => {
    d.stores = d.stores.filter((s) => s.id !== params.id);
    d.products = d.products.filter((p) => p.storeId !== params.id);
    d.orders = d.orders.filter((o) => o.storeId !== params.id);
    d.likes = d.likes.filter((l) => l.storeId !== params.id);
    d.bookmarks = d.bookmarks.filter((b) => b.storeId !== params.id);
  });

  return NextResponse.json({ ok: true });
}
