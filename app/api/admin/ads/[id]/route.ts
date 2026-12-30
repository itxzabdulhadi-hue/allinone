import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { mutateDb } from '@/lib/db';
import { sanitizeUrl } from '@/lib/security';
import type { AdPlacement } from '@/lib/types';

const VALID_PLACEMENTS = new Set<AdPlacement>(['explore', 'storefront', 'both']);

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const { error } = requireAdmin();
  if (error) return error;

  try {
    const body = await req.json();
    const updated = await mutateDb((d) => {
      const target = d.ads.find((a) => a.id === params.id);
      if (!target) return null;

      if (body.title !== undefined) target.title = String(body.title).trim().slice(0, 100) || target.title;
      if (body.description !== undefined) target.description = String(body.description).trim().slice(0, 260);
      if (body.imageUrl !== undefined) target.imageUrl = sanitizeUrl(String(body.imageUrl));
      if (body.linkUrl !== undefined) target.linkUrl = sanitizeUrl(String(body.linkUrl)) || '#';
      if (body.ctaText !== undefined) target.ctaText = String(body.ctaText).trim().slice(0, 32) || 'Learn More';
      if (body.badgeText !== undefined) target.badgeText = String(body.badgeText).trim().slice(0, 24) || 'Sponsored';
      if (VALID_PLACEMENTS.has(body.placement)) target.placement = body.placement;
      if (body.targetStoreId !== undefined) target.targetStoreId = body.targetStoreId ? String(body.targetStoreId) : null;
      if (typeof body.isActive === 'boolean') target.isActive = body.isActive;
      target.updatedAt = new Date().toISOString();
      return target;
    });

    if (!updated) return NextResponse.json({ error: 'Ad not found.' }, { status: 404 });
    return NextResponse.json({ ad: updated });
  } catch (err) {
    console.error('Update ad error:', err);
    return NextResponse.json({ error: 'Failed to update ad.' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const { error } = requireAdmin();
  if (error) return error;

  await mutateDb((d) => {
    d.ads = d.ads.filter((a) => a.id !== params.id);
  });
  return NextResponse.json({ ok: true });
}
