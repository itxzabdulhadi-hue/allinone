import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { mutateDb } from '@/lib/db';

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const { user, error } = requireAuth();
  if (error) return error;

  const result = await mutateDb((d) => {
    const store = d.stores.find((s) => s.id === params.id);
    if (!store) return null;

    const existingIdx = d.likes.findIndex((l) => l.userId === user.id && l.storeId === params.id);
    let liked = false;
    if (existingIdx >= 0) {
      d.likes.splice(existingIdx, 1);
      store.likesCount = Math.max(0, (store.likesCount || 0) - 1);
      liked = false;
    } else {
      d.likes.push({ userId: user.id, storeId: params.id, createdAt: new Date().toISOString() });
      store.likesCount = (store.likesCount || 0) + 1;
      liked = true;
    }
    return { liked, likesCount: store.likesCount };
  });

  if (!result) {
    return NextResponse.json({ error: 'Store not found.' }, { status: 404 });
  }
  return NextResponse.json(result);
}
