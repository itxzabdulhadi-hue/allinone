import { NextResponse } from 'next/server';
import { readDb } from '@/lib/db';
import { RESERVED_SUBDOMAINS } from '@/lib/constants';
import { sanitizeSubdomain, validateSubdomain } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const raw = url.searchParams.get('subdomain') || '';
  const excludeStoreId = url.searchParams.get('excludeId') || '';
  const clean = sanitizeSubdomain(raw);

  const check = validateSubdomain(clean);
  if (!check.valid) {
    return NextResponse.json({ available: false, subdomain: clean, reason: check.error });
  }
  if (RESERVED_SUBDOMAINS.has(clean)) {
    return NextResponse.json({ available: false, subdomain: clean, reason: `"${clean}" is a reserved subdomain.` });
  }

  const db = readDb();
  const taken = db.stores.some(
    (s) => s.subdomain.toLowerCase() === clean && (!excludeStoreId || s.id !== excludeStoreId)
  );
  if (taken) {
    return NextResponse.json({ available: false, subdomain: clean, reason: `"${clean}" is already taken.` });
  }

  return NextResponse.json({ available: true, subdomain: clean, reason: 'Available!' });
}
