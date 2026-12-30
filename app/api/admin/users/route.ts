import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { readDb, toSafeUser } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { error } = requireAdmin();
  if (error) return error;

  const db = readDb();
  const storeCounts = new Map<string, number>();
  for (const s of db.stores) storeCounts.set(s.ownerId, (storeCounts.get(s.ownerId) || 0) + 1);

  const users = db.users.map((u) => ({
    ...toSafeUser(u),
    storesCount: storeCounts.get(u.id) || 0,
  }));

  return NextResponse.json({ users });
}
