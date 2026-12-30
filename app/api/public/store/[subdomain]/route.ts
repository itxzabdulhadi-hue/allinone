import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { mutateDb, readDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request, { params }: { params: { subdomain: string } }) {
  const url = new URL(req.url);
  const trackView = url.searchParams.get('track') !== '0';
  const cleanSub = (params.subdomain || '').toLowerCase().trim();
  const currentUser = getCurrentUser();

  const db = readDb();
  const store = db.stores.find((s) => s.subdomain.toLowerCase() === cleanSub);

  if (!store) {
    return NextResponse.json({ error: 'Store not found.' }, { status: 404 });
  }

  const isOwnerOrAdmin = currentUser && (currentUser.id === store.ownerId || currentUser.role === 'admin');
  if ((store.isSuspended || !store.isLive) && !isOwnerOrAdmin) {
    return NextResponse.json(
      { error: store.isSuspended ? 'This store has been suspended.' : 'This store is not published yet.' },
      { status: 404 }
    );
  }

  if (trackView && !isOwnerOrAdmin) {
    await mutateDb((d) => {
      const target = d.stores.find((s) => s.id === store.id);
      if (target) target.views = (target.views || 0) + 1;
      for (const ad of d.ads) {
        if (
          target?.showAds &&
          ad.isActive &&
          (ad.placement === 'storefront' || ad.placement === 'both') &&
          (!ad.targetStoreId || ad.targetStoreId === target.id)
        ) {
          ad.impressions = (ad.impressions || 0) + 1;
        }
      }
    });
  }

  const freshDb = readDb();
  const freshStore = freshDb.stores.find((s) => s.id === store.id) || store;
  const products = freshDb.products.filter((p) => p.storeId === freshStore.id);
  const ads = freshStore.showAds
    ? freshDb.ads.filter(
        (a) =>
          a.isActive &&
          (a.placement === 'storefront' || a.placement === 'both') &&
          (!a.targetStoreId || a.targetStoreId === freshStore.id)
      )
    : [];

  const isLiked = currentUser
    ? freshDb.likes.some((l) => l.userId === currentUser.id && l.storeId === freshStore.id)
    : false;
  const isBookmarked = currentUser
    ? freshDb.bookmarks.some((b) => b.userId === currentUser.id && b.storeId === freshStore.id)
    : false;

  const owner = freshDb.users.find((u) => u.id === freshStore.ownerId);
  const templateRecord = freshDb.templates.find((t) => t.id === freshStore.template) || null;

  return NextResponse.json({
    store: {
      ...freshStore,
      ownerUsername: owner?.username || 'merchant',
      ownerAvatarUrl: owner?.avatarUrl || '',
      isLiked,
      isBookmarked,
    },
    products,
    ads,
    templateRecord,
    isOwnerOrAdmin: Boolean(isOwnerOrAdmin),
  });
}
