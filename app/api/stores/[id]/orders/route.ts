import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { requireAuth } from '@/lib/auth';
import { mutateDb, readDb } from '@/lib/db';
import { isValidEmail } from '@/lib/security';
import type { Order, OrderItem } from '@/lib/types';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const { user, error } = requireAuth();
  if (error) return error;

  const db = readDb();
  const store = db.stores.find((s) => s.id === params.id);
  if (!store) return NextResponse.json({ error: 'Store not found.' }, { status: 404 });
  if (store.ownerId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
  }

  const orders = db.orders
    .filter((o) => o.storeId === store.id)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return NextResponse.json({ orders });
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const db = readDb();
    const store = db.stores.find((s) => s.id === params.id);
    if (!store || !store.isLive || store.isSuspended) {
      return NextResponse.json({ error: 'Store is currently unavailable for orders.' }, { status: 404 });
    }

    const body = await req.json();
    const customerName = String(body.customerName || '').trim().slice(0, 80);
    const customerEmail = String(body.customerEmail || '').trim().toLowerCase();
    const customerPhone = String(body.customerPhone || '').trim().slice(0, 30);
    const shippingAddress = String(body.shippingAddress || '').trim().slice(0, 300);
    const notes = String(body.notes || '').trim().slice(0, 300);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !shippingAddress || !customerPhone) {
      return NextResponse.json(
        { error: 'Please fill in your name, phone number, and shipping address.' },
        { status: 400 }
      );
    }
    if (customerEmail && !isValidEmail(customerEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (rawItems.length === 0) {
      return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 });
    }

    const verifiedItems: OrderItem[] = [];
    let totalAmount = 0;

    for (const item of rawItems) {
      const prod = db.products.find((p) => p.id === item.productId && p.storeId === store.id);
      if (!prod) continue;
      const qty = Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1)));
      verifiedItems.push({
        productId: prod.id,
        name: prod.name,
        price: prod.price,
        quantity: qty,
        imageUrl: prod.imageUrl,
      });
      totalAmount += prod.price * qty;
    }

    if (verifiedItems.length === 0) {
      return NextResponse.json({ error: 'No valid products found in your order.' }, { status: 400 });
    }

    const now = new Date().toISOString();
    const orderNumber = `DVZ-${Math.floor(1000 + Math.random() * 9000)}`;
    const order: Order = {
      id: `order-${crypto.randomUUID()}`,
      orderNumber,
      storeId: store.id,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      notes,
      items: verifiedItems,
      totalAmount,
      currency: store.currency || 'Rs.',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    await mutateDb((d) => {
      d.orders.unshift(order);
      for (const item of verifiedItems) {
        const p = d.products.find((x) => x.id === item.productId);
        if (p) p.stock = Math.max(0, p.stock - item.quantity);
      }
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    console.error('Create order error:', err);
    return NextResponse.json({ error: 'Failed to place order.' }, { status: 500 });
  }
}
