import { NextResponse } from 'next/server';
import { readDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = readDb();
  const templates = db.templates
    .filter((t) => !t.isHidden)
    .map(({ htmlContent: _omit, ...rest }) => ({
      ...rest,
      hasCustomHtml: Boolean(_omit),
    }));
  return NextResponse.json({ templates });
}
