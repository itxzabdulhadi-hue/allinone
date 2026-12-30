import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { readDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { error } = requireAdmin();
  if (error) return error;

  const db = readDb();
  const totalUsers = db.users.length;
  const totalMerchants = db.users.filter((u) => u.isMerchant).length;
  const totalStores = db.stores.length;
  const liveStores = db.stores.filter((s) => s.isLive && !s.isSuspended).length;
  const totalProducts = db.products.length;
  const totalOrders = db.orders.length;
  const totalViews = db.stores.reduce((acc, s) => acc + (s.views || 0), 0);
  const totalLikes = db.stores.reduce((acc, s) => acc + (s.likesCount || 0), 0);
  const totalBookmarks = db.stores.reduce((acc, s) => acc + (s.bookmarksCount || 0), 0);
  const activeAds = db.ads.filter((a) => a.isActive).length;
  const totalAdClicks = db.ads.reduce((acc, a) => acc + (a.clicks || 0), 0);
  const totalAdImpressions = db.ads.reduce((acc, a) => acc + (a.impressions || 0), 0);
  const gmv = db.orders.reduce((acc, o) => acc + (o.totalAmount || 0), 0);

  return NextResponse.json({
    stats: {
      totalUsers,
      totalMerchants,
      totalStores,
      liveStores,
      totalProducts,
      totalOrders,
      totalViews,
      totalLikes,
      totalBookmarks,
      activeAds,
      totalAdClicks,
      totalAdImpressions,
      gmv,
    },
  });
}
