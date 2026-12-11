import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const disputeResolutionSchema = z.object({
  decision: z.enum(['CANCELLED', 'COMPLETED']),
  reason: z.string().trim().min(5).max(1000),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const actor = await getSession();
  if (!actor) return NextResponse.json({ error: 'Please log in.' }, { status: 401 });
  if (actor.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'Super Admin access is required.' }, { status: 403 });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'The dispute decision could not be read.' }, { status: 400 });
  }
  const parsed = disputeResolutionSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Choose a decision and enter a reason.' }, { status: 400 });

  const { jobId } = await params;
  try {
    const applied = await prisma.$transaction(async transaction => {
      const job = await transaction.jobRequest.findUnique({
        where: { id: jobId },
        select: { id: true, status: true, booking: { select: { id: true, status: true } } },
      });
      if (!job || job.status !== 'DISPUTED') return false;

      const updatedJob = await transaction.jobRequest.updateMany({
        where: { id: jobId, status: 'DISPUTED' },
        data: { status: parsed.data.decision },
      });
      if (updatedJob.count !== 1) return false;

      let bookingId: string | null = null;
      if (job.booking) {
        const updatedBooking = await transaction.booking.updateMany({
          where: { id: job.booking.id, status: { notIn: ['CANCELLED', 'COMPLETED'] } },
          data: {
            status: parsed.data.decision,
            cancellationReason: parsed.data.decision === 'CANCELLED' ? parsed.data.reason : null,
            completedAt: parsed.data.decision === 'COMPLETED' ? new Date() : null,
          },
        });
        if (updatedBooking.count !== 1) throw new Error('DISPUTED_BOOKING_CHANGED');
        bookingId = job.booking.id;
      }

      await transaction.jobEvent.create({
        data: {
          jobId,
          bookingId,
          actorId: actor.id,
          eventType: 'ADMIN_DISPUTE_RESOLVED',
          fromStatus: 'DISPUTED',
          toStatus: parsed.data.decision,
          metadata: { reason: parsed.data.reason },
        },
      });
      await transaction.auditLog.create({
        data: {
          actorId: actor.id,
          action: 'JOB_DISPUTE_RESOLVED',
          entityType: 'JOB',
          entityId: jobId,
          metadata: { decision: parsed.data.decision, reason: parsed.data.reason, bookingId },
        },
      });
      return true;
    });
    if (!applied) return NextResponse.json({ error: 'The job is not currently disputed.' }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === 'DISPUTED_BOOKING_CHANGED') {
      return NextResponse.json({ error: 'The associated booking changed; refresh the dispute before resolving it.' }, { status: 409 });
    }
    console.error('admin_dispute_resolution_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to resolve this dispute.' }, { status: 500 });
  }
}
