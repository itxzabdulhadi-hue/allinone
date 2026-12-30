import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getCurrentUser, requireAuth } from '@/lib/auth';
import { mutateDb, readDb } from '@/lib/db';
import { getEffectiveSettings } from '@/lib/settings';
import { RESERVED_SUBDOMAINS } from '@/lib/constants';
import { getTemplateById } from '@/lib/templates';
import { isSafeHexColor, sanitizeSubdomain, sanitizeUrl, validateSubdomain } from '@/lib/security';
import type { Product, Store, StoreWithMeta } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').trim().toLowerCase();
  const category = (url.searchParams.get('category') || 'All').trim();
  const sort = (url.searchParams.get('sort') || 'trending').trim();
  const featuredOnly = url.searchParams.get('featured') === 'true';
  const bookmarkedOnly = url.searchParams.get('bookmarked') === 'true';
  const likedOnly = url.searchParams.get('liked') === 'true';

  const currentUser = getCurrentUser();
  const db = readDb();

  const likedSet = new Set(
    currentUser ? db.likes.filter((l) => l.userId === currentUser.id).map((l) => l.storeId) : []
  );
  const bookmarkedSet = new Set(
    currentUser ? db.bookmarks.filter((b) => b.userId === currentUser.id).map((b) => b.storeId) : []
  );

  let stores = db.stores.filter((s) => s.isLive && !s.isSuspended);

  if (featuredOnly) {
    stores = stores.filter((s) => s.isFeatured);
  }
  if (category && category !== 'All') {
    stores = stores.filter((s) => s.category.toLowerCase() === category.toLowerCase());
  }
  if (q) {
    stores = stores.filter(
      (s) =>
        s.storeName.toLowerCase().includes(q) ||
        s.subdomain.toLowerCase().includes(q) ||
        s.tagline.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
    );
  }
  if (bookmarkedOnly) {
    stores = stores.filter((s) => bookmarkedSet.has(s.id));
  }
  if (likedOnly) {
    stores = stores.filter((s) => likedSet.has(s.id));
  }

  switch (sort) {
    case 'likes':
      stores.sort((a, b) => b.likesCount - a.likesCount);
      break;
    case 'bookmarks':
      stores.sort((a, b) => b.bookmarksCount - a.bookmarksCount);
      break;
    case 'newest':
      stores.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      break;
    case 'views':
      stores.sort((a, b) => b.views - a.views);
      break;
    default:
      stores.sort((a, b) => {
        const scoreA = (a.isFeatured ? 500 : 0) + a.views * 0.4 + a.likesCount * 3 + a.bookmarksCount * 4;
        const scoreB = (b.isFeatured ? 500 : 0) + b.views * 0.4 + b.likesCount * 3 + b.bookmarksCount * 4;
        return scoreB - scoreA;
      });
  }

  const usersMap = new Map(db.users.map((u) => [u.id, u]));
  const productCounts = new Map<string, number>();
  for (const p of db.products) {
    productCounts.set(p.storeId, (productCounts.get(p.storeId) || 0) + 1);
  }

  const enriched: StoreWithMeta[] = stores.map((s) => {
    const owner = usersMap.get(s.ownerId);
    return {
      ...s,
      ownerUsername: owner?.username || 'merchant',
      ownerAvatarUrl: owner?.avatarUrl || '',
      productsCount: productCounts.get(s.id) || 0,
      isLiked: likedSet.has(s.id),
      isBookmarked: bookmarkedSet.has(s.id),
    };
  });

  return NextResponse.json({ stores: enriched, total: enriched.length });
}

export async function POST(req: Request) {
  const { user, error } = requireAuth();
  if (error) return error;

  const db = readDb();
  const dbUser = db.users.find((u) => u.id === user.id);
  if (!dbUser) {
    return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
  }
  if (!dbUser.isMerchant && dbUser.role !== 'admin') {
    return NextResponse.json(
      { error: 'Please turn your account into a Merchant first to create a store.' },
      { status: 403 }
    );
  }

  // Enforce 1 free website slot per merchant (admins have unlimited slots)
  const existingUserStores = db.stores.filter((s) => s.ownerId === user.id);
  if (dbUser.role !== 'admin' && existingUserStores.length >= 1) {
    return NextResponse.json(
      { error: 'Your free Merchant account includes 1 store slot. Manage your existing store in the Merchant Dashboard.' },
      { status: 409 }
    );
  }

  try {
    const settings = getEffectiveSettings();
    const body = await req.json();
    const storeName = String(body.storeName || '').trim().slice(0, 60);
    const subdomain = sanitizeSubdomain(String(body.subdomain || storeName));
    const templateDef = getTemplateById(String(body.template || 'dijla'), db.templates);
    const category = String(body.category || 'Fashion').trim().slice(0, 40);

    if (storeName.length < 2) {
      return NextResponse.json({ error: 'Please enter a store name (at least 2 characters).' }, { status: 400 });
    }
    const check = validateSubdomain(subdomain);
    if (!check.valid) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    if (RESERVED_SUBDOMAINS.has(subdomain)) {
      return NextResponse.json({ error: `"${subdomain}" is reserved. Please pick another subdomain.` }, { status: 409 });
    }
    if (db.stores.some((s) => s.subdomain.toLowerCase() === subdomain)) {
      return NextResponse.json({ error: `"${subdomain}.devzard.online" is already taken.` }, { status: 409 });
    }

    const now = new Date().toISOString();
    const storeId = `store-${crypto.randomUUID()}`;
    const newStore: Store = {
      id: storeId,
      ownerId: user.id,
      storeName,
      subdomain,
      tagline: String(body.tagline || 'Welcome to our official online store').trim().slice(0, 120),
      description: String(body.description || `${storeName} is powered by Devzard with the ${templateDef.name} template.`).trim().slice(0, 600),
      template: templateDef.id,
      themeMode: body.themeMode === 'dark' || body.themeMode === 'light' ? body.themeMode : templateDef.defaultThemeMode,
      themeColor: isSafeHexColor(body.themeColor, templateDef.defaultThemeColor),
      accentColor: isSafeHexColor(body.accentColor, templateDef.defaultAccentColor),
      fontStyle: templateDef.defaultFontStyle,
      heroTitle: String(body.heroTitle || `Discover ${storeName}`).trim().slice(0, 90),
      heroSubtitle: String(body.heroSubtitle || 'Curated quality products delivered right to your door.').trim().slice(0, 220),
      heroCtaText: 'Shop Now',
      heroImage:
        sanitizeUrl(body.heroImage) ||
        'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1400&q=80',
      logoUrl: sanitizeUrl(body.logoUrl),
      announcement: 'Grand Opening — Welcome to our brand new store!',
      showAnnouncement: true,
      contactEmail: user.email,
      contactPhone: '',
      currency: settings.defaultCurrency || 'Rs.',
      category,
      isLive: body.isLive !== false,
      isSuspended: false,
      isFeatured: false,
      isVerified: false,
      showAds: settings.defaultAdsOnNewStores,
      views: 1,
      likesCount: 0,
      bookmarksCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    const starterProducts: Product[] = [
      {
        id: `prod-${crypto.randomUUID()}`,
        storeId,
        name: 'Signature Bestseller Item',
        price: 2499,
        oldPrice: 3299,
        imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700&q=80',
        description: 'Edit this product name, price, description, and image from your private Merchant Admin Editor.',
        category: 'Featured',
        stock: 20,
        badge: 'BESTSELLER',
        isFeatured: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `prod-${crypto.randomUUID()}`,
        storeId,
        name: 'New Arrival Edition',
        price: 1799,
        oldPrice: 2299,
        imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700&q=80',
        description: 'Highlight your newest products with custom images, stock counts, and sale badges.',
        category: 'New',
        stock: 15,
        badge: 'NEW',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `prod-${crypto.randomUUID()}`,
        storeId,
        name: 'Everyday Classic Pack',
        price: 1299,
        oldPrice: 0,
        imageUrl: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=700&q=80',
        description: 'A starter product you can customize or replace anytime from your Merchant Admin Editor.',
        category: 'Essentials',
        stock: 30,
        badge: '',
        createdAt: now,
        updatedAt: now,
      },
    ];

    await mutateDb((d) => {
      d.stores.push(newStore);
      d.products.push(...starterProducts);
    });

    return NextResponse.json({ store: newStore, products: starterProducts }, { status: 201 });
  } catch (err) {
    console.error('Create store error:', err);
    return NextResponse.json({ error: 'Failed to create store.' }, { status: 500 });
  }
}
