import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireAdmin } from '@/lib/auth';
import { mutateDb, readDb } from '@/lib/db';
import { sanitizeUrl } from '@/lib/security';
import type { Ad, AdPlacement } from '@/lib/types';

export const dynamic = 'force-dynamic';

const VALID_PLACEMENTS = new Set<AdPlacement>(['explore', 'storefront', 'both']);

export async function GET() {
  const { error } = requireAdmin();
  if (error) return error;

  const db = readDb();
  return NextResponse.json({ ads: db.ads });
}

export async function POST(req: Request) {
  const { error } = requireAdmin();
  if (error) return error;

  try {
    const body = await req.json();
    const title = String(body.title || '').trim().slice(0, 100);
    if (!title) {
      return NextResponse.json({ error: 'Ad title is required.' }, { status: 400 });
    }

    const placement = VALID_PLACEMENTS.has(body.placement) ? (body.placement as AdPlacement) : 'explore';
    const now = new Date().toISOString();

    const ad: Ad = {
      id: `ad-${crypto.randomUUID()}`,
      title,
      description: String(body.description || '').trim().slice(0, 260),
      imageUrl: sanitizeUrl(String(body.imageUrl || '')),
      linkUrl: sanitizeUrl(String(body.linkUrl || '#')) || '#',
      ctaText: String(body.ctaText || 'Learn More').trim().slice(0, 32) || 'Learn More',
      badgeText: String(body.badgeText || 'Sponsored').trim().slice(0, 24) || 'Sponsored',
      placement,
      targetStoreId: body.targetStoreId ? String(body.targetStoreId) : null,
      isActive: body.isActive !== false,
      impressions: 0,
      clicks: 0,
      createdAt: now,
      updatedAt: now,
    };

    await mutateDb((d) => {
      d.ads.unshift(ad);
    });

    return NextResponse.json({ ad }, { status: 201 });
  } catch (err) {
    console.error('Create ad error:', err);
    return NextResponse.json({ error: 'Failed to create ad.' }, { status: 500 });
  }
}
