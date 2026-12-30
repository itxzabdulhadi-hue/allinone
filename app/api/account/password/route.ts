import { NextResponse } from 'next/server';
import { getCurrentUserRaw, requireAuth } from '@/lib/auth';
import { mutateDb } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/security';

export async function POST(req: Request) {
  const { error } = requireAuth();
  if (error) return error;

  const rawUser = getCurrentUserRaw();
  if (!rawUser) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    const repeatPassword = String(body.repeatPassword || '');

    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'New password must be at least 6 characters.' }, { status: 400 });
    }
    if (newPassword !== repeatPassword) {
      return NextResponse.json({ error: 'New passwords do not match.' }, { status: 400 });
    }

    // Require current password verification if the user already has a local password
    if (rawUser.passwordHash) {
      if (!currentPassword || !verifyPassword(currentPassword, rawUser.passwordHash, rawUser.salt)) {
        return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
      }
    }

    const { hash, salt } = hashPassword(newPassword);
    await mutateDb((d) => {
      const target = d.users.find((u) => u.id === rawUser.id);
      if (target) {
        target.passwordHash = hash;
        target.salt = salt;
        target.updatedAt = new Date().toISOString();
      }
    });

    return NextResponse.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Change password error:', err);
    return NextResponse.json({ error: 'Failed to update password.' }, { status: 500 });
  }
}
