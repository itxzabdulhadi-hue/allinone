import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { mutateDb } from '@/lib/db';

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const { error } = requireAdmin();
  if (error) return error;

  try {
    const body = await req.json();
    const updated = await mutateDb((d) => {
      const target = d.stores.find((s) => s.id === params.id);
      if (!target) return null;
      if (typeof body.isLive === 'boolean') target.isLive = body.isLive;
      if (typeof body.isSuspended === 'boolean') target.isSuspended = body.isSuspended;
      if (typeof body.isFeatured === 'boolean') target.isFeatured = body.isFeatured;
      if (typeof body.isVerified === 'boolean') target.isVerified = body.isVerified;
      if (typeof body.showAds === 'boolean') target.showAds = body.showAds;
      if (body.storeName !== undefined) target.storeName = String(body.storeName).trim().slice(0, 60) || target.storeName;
      if (body.category !== undefined) target.category = String(body.category).trim().slice(0, 40) || target.category;
      target.updatedAt = new Date().toISOString();
      return target;
    });

    if (!updated) return NextResponse.json({ error: 'Store not found.' }, { status: 404 });
    return NextResponse.json({ store: updated });
  } catch (err) {
    console.error('Admin update store error:', err);
    return NextResponse.json({ error: 'Failed to update store.' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const { error } = requireAdmin();
  if (error) return error;

  await mutateDb((d) => {
    d.stores = d.stores.filter((s) => s.id !== params.id);
    d.products = d.products.filter((p) => p.storeId !== params.id);
    d.orders = d.orders.filter((o) => o.storeId !== params.id);
    d.likes = d.likes.filter((l) => l.storeId !== params.id);
    d.bookmarks = d.bookmarks.filter((b) => b.storeId !== params.id);
    d.ads = d.ads.map((a) => (a.targetStoreId === params.id ? { ...a, targetStoreId: null } : a));
  });

  return NextResponse.json({ ok: true });
}
