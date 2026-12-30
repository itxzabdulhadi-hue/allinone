import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireAdmin } from '@/lib/auth';
import { mutateDb, readDb } from '@/lib/db';
import { RESERVED_SUBDOMAINS } from '@/lib/constants';
import { getTemplateById } from '@/lib/templates';
import { isSafeHexColor, sanitizeSubdomain, sanitizeUrl, validateSubdomain } from '@/lib/security';
import type { Product, Store } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { error } = requireAdmin();
  if (error) return error;

  const db = readDb();
  const usersMap = new Map(db.users.map((u) => [u.id, u]));
  const productCounts = new Map<string, number>();
  const orderCounts = new Map<string, number>();
  for (const p of db.products) productCounts.set(p.storeId, (productCounts.get(p.storeId) || 0) + 1);
  for (const o of db.orders) orderCounts.set(o.storeId, (orderCounts.get(o.storeId) || 0) + 1);

  const stores = db.stores.map((s) => ({
    ...s,
    ownerUsername: usersMap.get(s.ownerId)?.username || 'unknown',
    ownerEmail: usersMap.get(s.ownerId)?.email || '',
    productsCount: productCounts.get(s.id) || 0,
    ordersCount: orderCounts.get(s.id) || 0,
  }));

  return NextResponse.json({ stores });
}

export async function POST(req: Request) {
  const { user: adminUser, error } = requireAdmin();
  if (error) return error;

  try {
    const body = await req.json();
    const storeName = String(body.storeName || '').trim().slice(0, 60);
    const subdomain = sanitizeSubdomain(String(body.subdomain || storeName));
    const db = readDb();
    const category = String(body.category || 'Fashion').trim().slice(0, 40);
    const templateDef = getTemplateById(String(body.template || 'dijla'), db.templates);

    if (storeName.length < 2) {
      return NextResponse.json({ error: 'Store name is required.' }, { status: 400 });
    }
    const check = validateSubdomain(subdomain);
    if (!check.valid) return NextResponse.json({ error: check.error }, { status: 400 });
    if (RESERVED_SUBDOMAINS.has(subdomain)) {
      return NextResponse.json({ error: `"${subdomain}" is reserved.` }, { status: 409 });
    }
    if (db.stores.some((s) => s.subdomain.toLowerCase() === subdomain)) {
      return NextResponse.json({ error: `"${subdomain}.devzard.online" is already taken.` }, { status: 409 });
    }

    const ownerId = body.ownerId && db.users.some((u) => u.id === body.ownerId) ? String(body.ownerId) : adminUser.id;
    const now = new Date().toISOString();
    const storeId = `store-${crypto.randomUUID()}`;

    const newStore: Store = {
      id: storeId,
      ownerId,
      storeName,
      subdomain,
      tagline: String(body.tagline || 'Official store hosted on Devzard').trim().slice(0, 140),
      description: String(body.description || `${storeName} — launched by Devzard admin.`).trim().slice(0, 600),
      template: templateDef.id,
      themeMode: body.themeMode === 'dark' || body.themeMode === 'light' ? body.themeMode : templateDef.defaultThemeMode,
      themeColor: isSafeHexColor(body.themeColor, templateDef.defaultThemeColor),
      accentColor: isSafeHexColor(body.accentColor, templateDef.defaultAccentColor),
      fontStyle: templateDef.defaultFontStyle,
      heroTitle: String(body.heroTitle || `Welcome to ${storeName}`).trim().slice(0, 90),
      heroSubtitle: String(body.heroSubtitle || 'Explore our newest arrivals and curated essentials.').trim().slice(0, 220),
      heroCtaText: 'Shop Now',
      heroImage:
        sanitizeUrl(body.heroImage) ||
        'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1400&q=80',
      logoUrl: sanitizeUrl(body.logoUrl),
      announcement: 'Welcome to our new Devzard store!',
      showAnnouncement: true,
      contactEmail: '',
      contactPhone: '',
      currency: 'Rs.',
      category,
      isLive: body.isLive !== false,
      isSuspended: false,
      isFeatured: Boolean(body.isFeatured),
      isVerified: Boolean(body.isVerified),
      showAds: body.showAds !== false,
      views: 0,
      likesCount: 0,
      bookmarksCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    const starterProduct: Product = {
      id: `prod-${crypto.randomUUID()}`,
      storeId,
      name: 'Featured Starter Product',
      price: 1999,
      oldPrice: 2499,
      imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&q=80',
      description: 'Sample product created automatically. Customize it anytime inside the Merchant Editor.',
      category: 'Featured',
      stock: 25,
      badge: 'NEW',
      isFeatured: true,
      createdAt: now,
      updatedAt: now,
    };

    await mutateDb((d) => {
      const owner = d.users.find((u) => u.id === ownerId);
      if (owner) owner.isMerchant = true;
      d.stores.unshift(newStore);
      d.products.push(starterProduct);
    });

    return NextResponse.json({ store: newStore }, { status: 201 });
  } catch (err) {
    console.error('Admin create store error:', err);
    return NextResponse.json({ error: 'Failed to create store.' }, { status: 500 });
  }
}
