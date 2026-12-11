import { NextResponse } from 'next/server';
import { createSession, getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in to activate a customer account.' }, { status: 401 });
  if (user.role !== 'PROVIDER') return NextResponse.json({ error: 'Switch to your provider account to continue.' }, { status: 403 });
  if (user.availableRoles.includes('CUSTOMER')) {
    return NextResponse.json({ error: 'A customer account is already assigned to this user.' }, { status: 409 });
  }

  try {
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: user.id },
      select: { city: true, area: true },
    });
    if (!profile?.city || !profile.area) {
      return NextResponse.json({ error: 'Complete your provider location before activating a customer account.' }, { status: 400 });
    }

    await prisma.$transaction(async transaction => {
      await transaction.customerProfile.create({
        data: { userId: user.id, city: profile.city!, area: profile.area! },
      });
      await transaction.userRoleAssignment.create({
        data: { userId: user.id, role: 'CUSTOMER', assignedById: user.id },
      });
      await transaction.auditLog.create({
        data: {
          actorId: user.id,
          action: 'CUSTOMER_ACCOUNT_ACTIVATED',
          entityType: 'USER',
          entityId: user.id,
        },
      });
    });

    await createSession({ id: user.id, name: user.name, email: user.email, role: 'CUSTOMER' });
    return NextResponse.json({ ok: true, redirectTo: '/dashboard' }, { status: 201 });
  } catch (error) {
    console.error('customer_account_activation_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to activate a customer account.' }, { status: 500 });
  }
}
