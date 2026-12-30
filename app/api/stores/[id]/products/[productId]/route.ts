import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { mutateDb, readDb } from '@/lib/db';
import { sanitizeUrl } from '@/lib/security';

export async function PATCH(
  req: Request,
  { params }: { params: { id: string; productId: string } }
) {
  const { user, error } = requireAuth();
  if (error) return error;

  const db = readDb();
  const store = db.stores.find((s) => s.id === params.id);
  if (!store) return NextResponse.json({ error: 'Store not found.' }, { status: 404 });
  if (store.ownerId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const updated = await mutateDb((d) => {
      const product = d.products.find((p) => p.id === params.productId && p.storeId === store.id);
      if (!product) return null;

      if (body.name !== undefined) product.name = String(body.name).trim().slice(0, 120) || product.name;
      if (body.price !== undefined) product.price = Math.max(0, Number(body.price) || 0);
      if (body.oldPrice !== undefined) product.oldPrice = Math.max(0, Number(body.oldPrice) || 0);
      if (body.imageUrl !== undefined) product.imageUrl = sanitizeUrl(String(body.imageUrl));
      if (body.description !== undefined) product.description = String(body.description).trim().slice(0, 600);
      if (body.category !== undefined) product.category = String(body.category).trim().slice(0, 40) || 'General';
      if (body.stock !== undefined) product.stock = Math.max(0, Math.floor(Number(body.stock) || 0));
      if (body.badge !== undefined) product.badge = String(body.badge).trim().slice(0, 20).toUpperCase();
      if (typeof body.isFeatured === 'boolean') product.isFeatured = body.isFeatured;
      product.updatedAt = new Date().toISOString();
      return product;
    });

    if (!updated) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    return NextResponse.json({ product: updated });
  } catch (err) {
    console.error('Update product error:', err);
    return NextResponse.json({ error: 'Failed to update product.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string; productId: string } }
) {
  const { user, error } = requireAuth();
  if (error) return error;

  const db = readDb();
  const store = db.stores.find((s) => s.id === params.id);
  if (!store) return NextResponse.json({ error: 'Store not found.' }, { status: 404 });
  if (store.ownerId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  await mutateDb((d) => {
    d.products = d.products.filter((p) => !(p.id === params.productId && p.storeId === store.id));
  });

  return NextResponse.json({ ok: true });
}
