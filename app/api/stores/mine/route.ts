import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { readDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { user, error } = requireAuth();
  if (error) return error;

  const url = new URL(req.url);
  const requestedStoreId = url.searchParams.get('storeId');
  const db = readDb();

  let store = requestedStoreId
    ? db.stores.find((s) => s.id === requestedStoreId && (s.ownerId === user.id || user.role === 'admin'))
    : db.stores.find((s) => s.ownerId === user.id);

  if (!store && requestedStoreId && user.role !== 'admin') {
    return NextResponse.json({ error: 'You do not have permission to edit this store.' }, { status: 403 });
  }

  if (!store) {
    return NextResponse.json({ store: null, products: [], orders: [], ads: [] });
  }

  const products = db.products.filter((p) => p.storeId === store!.id);
  const orders = db.orders
    .filter((o) => o.storeId === store!.id)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const ads = db.ads.filter(
    (a) =>
      a.isActive &&
      (a.placement === 'storefront' || a.placement === 'both') &&
      (!a.targetStoreId || a.targetStoreId === store!.id)
  );
  const templateRecord = db.templates.find((t) => t.id === store!.template) || null;

  return NextResponse.json({ store, products, orders, ads, templateRecord });
}
