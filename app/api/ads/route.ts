import { NextResponse } from 'next/server';
import { readDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const placement = url.searchParams.get('placement') || 'explore';
  const storeId = url.searchParams.get('storeId') || null;

  const db = readDb();
  const ads = db.ads.filter((a) => {
    if (!a.isActive) return false;
    if (placement === 'explore') {
      return a.placement === 'explore' || a.placement === 'both';
    }
    if (placement === 'storefront') {
      const placementOk = a.placement === 'storefront' || a.placement === 'both';
      const targetOk = !a.targetStoreId || (storeId && a.targetStoreId === storeId);
      return placementOk && targetOk;
    }
    return true;
  });

  return NextResponse.json({ ads });
}
