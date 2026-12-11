import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const userActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('status'), status: z.enum(['ACTIVE', 'SUSPENDED']) }),
  z.object({ action: z.literal('role'), role: z.enum(['CUSTOMER', 'PROVIDER', 'ADMIN', 'SUPPORT']), enabled: z.boolean() }),
]);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getSession();
  if (!actor) return NextResponse.json({ error: 'Please log in.' }, { status: 401 });
  if (actor.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'Super Admin access is required.' }, { status: 403 });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'The account update could not be read.' }, { status: 400 });
  }
  const parsed = userActionSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Choose a supported account action.' }, { status: 400 });
  const action = parsed.data;
  const { id } = await params;
  if (id === actor.id) return NextResponse.json({ error: 'You cannot change your own account through this control.' }, { status: 409 });

  try {
    const target = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        roleAssignments: { select: { role: true } },
        customerProfile: { select: { id: true } },
        providerProfile: { select: { id: true } },
      },
    });
    if (!target) return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    if (target.roleAssignments.some(assignment => assignment.role === 'SUPER_ADMIN')) {
      return NextResponse.json({ error: 'Super Admin accounts require a separate owner recovery process.' }, { status: 403 });
    }

    if (action.action === 'status') {
      if (target.status === action.status) return NextResponse.json({ ok: true });
      await prisma.$transaction(async transaction => {
        await transaction.user.update({ where: { id }, data: { status: action.status } });
        await transaction.auditLog.create({
          data: {
            actorId: actor.id,
            action: action.status === 'SUSPENDED' ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
            entityType: 'USER',
            entityId: id,
            metadata: { previousStatus: target.status, status: action.status },
          },
        });
      });
      return NextResponse.json({ ok: true });
    }

    if (action.enabled && action.role === 'CUSTOMER' && !target.customerProfile) {
      return NextResponse.json({ error: 'A customer profile is required before assigning customer access.' }, { status: 409 });
    }
    if (action.enabled && action.role === 'PROVIDER' && !target.providerProfile) {
      return NextResponse.json({ error: 'A provider profile is required before assigning provider access.' }, { status: 409 });
    }
    const alreadyAssigned = target.roleAssignments.some(assignment => assignment.role === action.role);
    if (alreadyAssigned === action.enabled) return NextResponse.json({ ok: true });

    await prisma.$transaction(async transaction => {
      if (action.enabled) {
        await transaction.userRoleAssignment.create({
          data: { userId: id, role: action.role, assignedById: actor.id },
        });
      } else {
        const roleCount = await transaction.userRoleAssignment.count({ where: { userId: id } });
        if (roleCount <= 1) throw new Error('LAST_ACCOUNT_ROLE');
        await transaction.userRoleAssignment.delete({ where: { userId_role: { userId: id, role: action.role } } });
      }
      await transaction.auditLog.create({
        data: {
          actorId: actor.id,
          action: action.enabled ? 'USER_ROLE_GRANTED' : 'USER_ROLE_REVOKED',
          entityType: 'USER',
          entityId: id,
          metadata: { role: action.role },
        },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'LAST_ACCOUNT_ROLE') {
      return NextResponse.json({ error: 'Every user must keep at least one account role.' }, { status: 409 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
      return NextResponse.json({ error: 'The account changed during this update. Refresh and try again.' }, { status: 409 });
    }
    console.error('admin_user_update_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to update this user.' }, { status: 500 });
  }
}
