import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireAuth } from '@/lib/auth';
import { mutateDb, readDb } from '@/lib/db';
import { sanitizeUrl } from '@/lib/security';
import type { Product } from '@/lib/types';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const db = readDb();
  const products = db.products.filter((p) => p.storeId === params.id);
  return NextResponse.json({ products });
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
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

  try {
    const body = await req.json();
    const name = String(body.name || '').trim().slice(0, 120);
    if (!name) {
      return NextResponse.json({ error: 'Product name is required.' }, { status: 400 });
    }

    const now = new Date().toISOString();
    const product: Product = {
      id: `prod-${crypto.randomUUID()}`,
      storeId: store.id,
      name,
      price: Math.max(0, Number(body.price) || 0),
      oldPrice: Math.max(0, Number(body.oldPrice) || 0),
      imageUrl: sanitizeUrl(String(body.imageUrl || '')),
      description: String(body.description || '').trim().slice(0, 600),
      category: String(body.category || 'General').trim().slice(0, 40) || 'General',
      stock: Math.max(0, Math.floor(Number(body.stock) || 0)),
      badge: String(body.badge || '').trim().slice(0, 20).toUpperCase(),
      isFeatured: Boolean(body.isFeatured),
      createdAt: now,
      updatedAt: now,
    };

    await mutateDb((d) => {
      d.products.unshift(product);
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    console.error('Create product error:', err);
    return NextResponse.json({ error: 'Failed to create product.' }, { status: 500 });
  }
}
