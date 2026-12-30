import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { mutateDb, readDb, toSafeUser } from '@/lib/db';
import { isValidEmail, sanitizeUrl } from '@/lib/security';

export async function PATCH(req: Request) {
  const { user, error } = requireAuth();
  if (error) return error;

  try {
    const body = await req.json();
    const db = readDb();

    const nextUsername =
      body.username !== undefined ? String(body.username).trim().replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 24) : user.username;
    const nextEmail = body.email !== undefined ? String(body.email).trim().toLowerCase() : user.email;
    const nextBio = body.bio !== undefined ? String(body.bio).trim().slice(0, 300) : user.bio;
    const nextAvatarUrl = body.avatarUrl !== undefined ? sanitizeUrl(String(body.avatarUrl)) : user.avatarUrl;
    const validThemes = new Set(['white', 'silver', 'black', 'oled']);
    const nextTheme =
      body.preferredTheme !== undefined && validThemes.has(String(body.preferredTheme))
        ? (String(body.preferredTheme) as 'white' | 'silver' | 'black' | 'oled')
        : user.preferredTheme;

    if (nextUsername.length < 3) {
      return NextResponse.json({ error: 'Username must be at least 3 characters.' }, { status: 400 });
    }
    if (!isValidEmail(nextEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (db.users.some((u) => u.id !== user.id && u.username.toLowerCase() === nextUsername.toLowerCase())) {
      return NextResponse.json({ error: 'Username is already taken.' }, { status: 409 });
    }
    if (db.users.some((u) => u.id !== user.id && u.email.toLowerCase() === nextEmail)) {
      return NextResponse.json({ error: 'Email is already used by another account.' }, { status: 409 });
    }

    const updated = await mutateDb((d) => {
      const target = d.users.find((u) => u.id === user.id);
      if (!target) return null;
      target.username = nextUsername;
      target.email = nextEmail;
      target.bio = nextBio;
      target.avatarUrl = nextAvatarUrl;
      if (nextTheme) target.preferredTheme = nextTheme;
      target.updatedAt = new Date().toISOString();
      return toSafeUser(target);
    });

    if (!updated) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }
    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error('Update profile error:', err);
    return NextResponse.json({ error: 'Failed to update account profile.' }, { status: 500 });
  }
}
