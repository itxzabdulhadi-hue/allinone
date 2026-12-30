import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { mutateDb, readDb } from '@/lib/db';
import type { OrderStatus } from '@/lib/types';

const ALLOWED_STATUSES = new Set<OrderStatus>(['pending', 'processing', 'shipped', 'delivered', 'cancelled']);

export async function PATCH(
  req: Request,
  { params }: { params: { id: string; orderId: string } }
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
    const status = String(body.status || '') as OrderStatus;
    if (!ALLOWED_STATUSES.has(status)) {
      return NextResponse.json({ error: 'Invalid order status.' }, { status: 400 });
    }

    const updated = await mutateDb((d) => {
      const order = d.orders.find((o) => o.id === params.orderId && o.storeId === store.id);
      if (!order) return null;
      order.status = status;
      order.updatedAt = new Date().toISOString();
      return order;
    });

    if (!updated) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error('Update order error:', err);
    return NextResponse.json({ error: 'Failed to update order status.' }, { status: 500 });
  }
}
