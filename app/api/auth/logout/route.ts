import { NextResponse } from 'next/server';
import { clearSessionCookie, destroySession, getSessionTokenFromCookies } from '@/lib/auth';

export async function POST() {
  const token = getSessionTokenFromCookies();
  await destroySession(token);
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
