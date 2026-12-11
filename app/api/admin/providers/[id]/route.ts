import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const verificationSchema = z.object({
  decision: z.enum(['VERIFIED', 'REJECTED']),
  reason: z.string().trim().max(1000).optional(),
}).superRefine((value, context) => {
  if (value.decision === 'REJECTED' && !value.reason) {
    context.addIssue({ code: 'custom', message: 'A reason is required when rejecting verification.', path: ['reason'] });
  }
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getSession();
  if (!actor) return NextResponse.json({ error: 'Please log in.' }, { status: 401 });
  if (actor.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'Super Admin access is required.' }, { status: 403 });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'The verification decision could not be read.' }, { status: 400 });
  }
  const parsed = verificationSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Choose a valid verification decision.' }, { status: 400 });

  const { id } = await params;
  try {
    const result = await prisma.$transaction(async transaction => {
      const updated = await transaction.providerProfile.updateMany({
        where: { userId: id, verificationStatus: 'PENDING' },
        data: {
          verificationStatus: parsed.data.decision,
          verificationReason: parsed.data.decision === 'REJECTED' ? parsed.data.reason : null,
        },
      });
      if (updated.count !== 1) return false;
      await transaction.auditLog.create({
        data: {
          actorId: actor.id,
          action: parsed.data.decision === 'VERIFIED' ? 'PROVIDER_VERIFIED' : 'PROVIDER_VERIFICATION_REJECTED',
          entityType: 'PROVIDER_PROFILE',
          entityId: id,
          metadata: parsed.data.decision === 'REJECTED' ? { reason: parsed.data.reason } : undefined,
        },
      });
      return true;
    });
    if (!result) return NextResponse.json({ error: 'Only a pending provider application can be reviewed.' }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('admin_provider_review_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to update provider verification.' }, { status: 500 });
  }
}
