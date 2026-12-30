import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { mutateDb, toSafeUser } from '@/lib/db';

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const { user: adminUser, error } = requireAdmin();
  if (error) return error;

  try {
    const body = await req.json();
    const updated = await mutateDb((d) => {
      const target = d.users.find((u) => u.id === params.id);
      if (!target) return null;
      if (typeof body.isMerchant === 'boolean') target.isMerchant = body.isMerchant;
      if (typeof body.isSuspended === 'boolean' && target.id !== adminUser.id) {
        target.isSuspended = body.isSuspended;
      }
      if ((body.role === 'user' || body.role === 'admin') && target.id !== adminUser.id) {
        target.role = body.role;
      }
      target.updatedAt = new Date().toISOString();
      return toSafeUser(target);
    });

    if (!updated) return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error('Admin update user error:', err);
    return NextResponse.json({ error: 'Failed to update user.' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const { user: adminUser, error } = requireAdmin();
  if (error) return error;

  if (params.id === adminUser.id) {
    return NextResponse.json({ error: 'You cannot delete your own admin account.' }, { status: 400 });
  }

  await mutateDb((d) => {
    const storeIds = new Set(d.stores.filter((s) => s.ownerId === params.id).map((s) => s.id));
    d.users = d.users.filter((u) => u.id !== params.id);
    d.sessions = d.sessions.filter((s) => s.userId !== params.id);
    d.stores = d.stores.filter((s) => s.ownerId !== params.id);
    d.products = d.products.filter((p) => !storeIds.has(p.storeId));
    d.orders = d.orders.filter((o) => !storeIds.has(o.storeId));
    d.likes = d.likes.filter((l) => l.userId !== params.id && !storeIds.has(l.storeId));
    d.bookmarks = d.bookmarks.filter((b) => b.userId !== params.id && !storeIds.has(b.storeId));
  });

  return NextResponse.json({ ok: true });
}
