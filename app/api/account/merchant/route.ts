import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { mutateDb, toSafeUser } from '@/lib/db';
import { getEffectiveSettings } from '@/lib/settings';

export async function POST() {
  const { user, error } = requireAuth();
  if (error) return error;

  const settings = getEffectiveSettings();
  if (!settings.allowMerchants && user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Merchant upgrades are currently paused by the platform administrator.' },
      { status: 403 }
    );
  }

  const updated = await mutateDb((d) => {
    const target = d.users.find((u) => u.id === user.id);
    if (!target) return null;
    target.isMerchant = true;
    target.updatedAt = new Date().toISOString();
    return toSafeUser(target);
  });

  if (!updated) {
    return NextResponse.json({ error: 'User not found.' }, { status: 404 });
  }

  return NextResponse.json({
    user: updated,
    message: 'Your account is now a Merchant! You have 1 free store slot and 1 free .devzard.online domain.',
  });
}
