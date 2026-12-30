import { NextResponse } from 'next/server';
import { readDb, toSafeUser } from '@/lib/db';
import { attachSessionCookie, createSession } from '@/lib/auth';
import { verifyPassword } from '@/lib/security';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return NextResponse.json({ error: 'Please enter both email and password.' }, { status: 400 });
    }

    const db = readDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }
    if (user.isSuspended) {
      return NextResponse.json({ error: 'This account has been suspended by an administrator.' }, { status: 403 });
    }
    if (user.authProvider === 'google' && !user.passwordHash) {
      return NextResponse.json(
        { error: 'This account uses Google Sign-In. Please continue with Google.' },
        { status: 400 }
      );
    }

    const ok = verifyPassword(password, user.passwordHash, user.salt);
    if (!ok) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const token = await createSession(user.id);
    const res = NextResponse.json({ user: toSafeUser(user) });
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Login failed. Please try again.' }, { status: 500 });
  }
}
