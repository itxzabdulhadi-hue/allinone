import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getPublicPlatformConfig } from '@/lib/settings';
import { readDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = getCurrentUser();
  const platformConfig = getPublicPlatformConfig();
  const googleEnabled = platformConfig.googleEnabled;
  if (!user) {
    return NextResponse.json({
      user: null,
      googleEnabled,
      platformConfig,
      bookmarkedStoreIds: [],
      likedStoreIds: [],
      myStoreId: null,
    });
  }

  const db = readDb();
  const bookmarkedStoreIds = db.bookmarks.filter((b) => b.userId === user.id).map((b) => b.storeId);
  const likedStoreIds = db.likes.filter((l) => l.userId === user.id).map((l) => l.storeId);
  const myStore = db.stores.find((s) => s.ownerId === user.id) || null;

  return NextResponse.json({
    user,
    googleEnabled,
    platformConfig,
    bookmarkedStoreIds,
    likedStoreIds,
    myStoreId: myStore ? myStore.id : null,
    myStoreSubdomain: myStore ? myStore.subdomain : null,
  });
}
