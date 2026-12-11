import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in to submit your profile for review.' }, { status: 401 });
  if (user.role !== 'PROVIDER') return NextResponse.json({ error: 'Switch to your provider account to continue.' }, { status: 403 });

  try {
    const updated = await prisma.$transaction(async transaction => {
      const result = await transaction.providerProfile.updateMany({
        where: { userId: user.id, verificationStatus: { in: ['NOT_SUBMITTED', 'REJECTED'] } },
        data: { verificationStatus: 'PENDING', verificationReason: null },
      });
      if (result.count !== 1) return false;
      await transaction.auditLog.create({
        data: {
          actorId: user.id,
          action: 'PROVIDER_VERIFICATION_SUBMITTED',
          entityType: 'PROVIDER_PROFILE',
          entityId: user.id,
        },
      });
      return true;
    });
    if (!updated) return NextResponse.json({ error: 'Your profile is already under review or verified.' }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('provider_verification_submit_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to submit your profile for review.' }, { status: 500 });
  }
}
