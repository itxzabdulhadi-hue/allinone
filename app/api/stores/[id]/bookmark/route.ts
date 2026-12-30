import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { mutateDb } from '@/lib/db';

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const { user, error } = requireAuth();
  if (error) return error;

  const result = await mutateDb((d) => {
    const store = d.stores.find((s) => s.id === params.id);
    if (!store) return null;

    const existingIdx = d.bookmarks.findIndex((b) => b.userId === user.id && b.storeId === params.id);
    let bookmarked = false;
    if (existingIdx >= 0) {
      d.bookmarks.splice(existingIdx, 1);
      store.bookmarksCount = Math.max(0, (store.bookmarksCount || 0) - 1);
      bookmarked = false;
    } else {
      d.bookmarks.push({ userId: user.id, storeId: params.id, createdAt: new Date().toISOString() });
      store.bookmarksCount = (store.bookmarksCount || 0) + 1;
      bookmarked = true;
    }
    return { bookmarked, bookmarksCount: store.bookmarksCount };
  });

  if (!result) {
    return NextResponse.json({ error: 'Store not found.' }, { status: 404 });
  }
  return NextResponse.json(result);
}
