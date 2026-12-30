import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { mutateDb, readDb, toSafeUser } from './db';
import { generateToken } from './security';
import { SESSION_COOKIE_NAME } from './constants';
import type { SafeUser, User } from './types';

const SESSION_DAYS = 30;

export async function createSession(userId: string): Promise<string> {
  const token = generateToken(32);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await mutateDb((db) => {
    // Prune expired sessions opportunistically
    const nowIso = now.toISOString();
    db.sessions = db.sessions.filter((s) => s.expiresAt > nowIso);
    db.sessions.push({
      token,
      userId,
      createdAt: nowIso,
      expiresAt: expiresAt.toISOString(),
    });
  });

  return token;
}

export async function destroySession(token?: string): Promise<void> {
  if (!token) return;
  await mutateDb((db) => {
    db.sessions = db.sessions.filter((s) => s.token !== token);
  });
}

export function attachSessionCookie(res: NextResponse, token: string): void {
  const isSecure = process.env.COOKIE_SECURE === 'true';
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecure,
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
    maxAge: 0,
  });
}

export function getSessionTokenFromCookies(): string | undefined {
  return cookies().get(SESSION_COOKIE_NAME)?.value;
}

export function getCurrentUserRaw(): User | null {
  const token = getSessionTokenFromCookies();
  if (!token) return null;

  const db = readDb();
  const session = db.sessions.find((s) => s.token === token);
  if (!session) return null;
  if (session.expiresAt < new Date().toISOString()) return null;

  const user = db.users.find((u) => u.id === session.userId);
  if (!user || user.isSuspended) return null;
  return user;
}

export function getCurrentUser(): SafeUser | null {
  const user = getCurrentUserRaw();
  return user ? toSafeUser(user) : null;
}

export function requireAuth(): { user: SafeUser; error?: undefined } | { user?: undefined; error: NextResponse } {
  const user = getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ error: 'Authentication required. Please log in.' }, { status: 401 }) };
  }
  return { user };
}

export function requireAdmin(): { user: SafeUser; error?: undefined } | { user?: undefined; error: NextResponse } {
  const user = getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }) };
  }
  if (user.role !== 'admin') {
    return { error: NextResponse.json({ error: 'Admin access required.' }, { status: 403 }) };
  }
  return { user };
}
