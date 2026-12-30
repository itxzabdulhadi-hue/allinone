import { NextResponse } from 'next/server';
import { mutateDb } from '@/lib/db';

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const ad = await mutateDb((d) => {
    const target = d.ads.find((a) => a.id === params.id);
    if (!target) return null;
    target.clicks = (target.clicks || 0) + 1;
    return target;
  });
  if (!ad) return NextResponse.json({ error: 'Ad not found.' }, { status: 404 });
  return NextResponse.json({ clicks: ad.clicks });
}
