import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { bookingTransitions, getBookingTransitionConflict, getDisputeTransitionConflict } from '@/lib/bookings';

const transitionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.enum(['START_WORK', 'REQUEST_COMPLETION', 'CONFIRM_COMPLETION', 'CANCEL']) }),
  z.object({ action: z.literal('OPEN_DISPUTE'), reason: z.string().trim().min(10).max(1000) }),
]);

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });

  const parsed = transitionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Choose a valid booking action.' }, { status: 400 });
  const { action } = parsed.data;
  const transition = action === 'OPEN_DISPUTE' ? null : bookingTransitions[action];

  try {
    const { id } = await params;
    const result = await prisma.$transaction(async tx => {
      const booking = await tx.booking.findUnique({
        where: { id },
        select: { id: true, jobId: true, customerId: true, providerId: true, status: true, job: { select: { title: true, status: true } } },
      });
      if (!booking) throw new Error('BOOKING_NOT_FOUND');
      const isCustomer = booking.customerId === user.id;
      if (action === 'OPEN_DISPUTE') {
        const conflict = getDisputeTransitionConflict(user.id, booking, {
          bookingStatus: booking.status,
          jobStatus: booking.job.status,
        });
        if (conflict) throw new Error(conflict);
        const updatedBooking = await tx.booking.updateMany({
          where: { id, status: booking.status },
          data: { status: 'DISPUTED' },
        });
        if (updatedBooking.count !== 1) throw new Error('BOOKING_STATE_CONFLICT');
        const updatedJob = await tx.jobRequest.updateMany({
          where: { id: booking.jobId, status: booking.job.status },
          data: { status: 'DISPUTED' },
        });
        if (updatedJob.count !== 1) throw new Error('BOOKING_STATE_CONFLICT');
        const recipientId = isCustomer ? booking.providerId : booking.customerId;
        await tx.jobEvent.create({
          data: {
            jobId: booking.jobId,
            bookingId: booking.id,
            actorId: user.id,
            eventType: 'BOOKING_DISPUTE_OPENED',
            fromStatus: booking.job.status,
            toStatus: 'DISPUTED',
            metadata: { reason: parsed.data.reason },
          },
        });
        await tx.auditLog.create({
          data: { actorId: user.id, action: 'BOOKING_DISPUTE_OPENED', entityType: 'Booking', entityId: booking.id },
        });
        await tx.notification.create({
          data: {
            userId: recipientId,
            title: 'A booking dispute was opened',
            body: `A participant opened a dispute for “${booking.job.title}”.`,
            href: '/support/new',
          },
        });
        return { status: 'DISPUTED' };
      }

      if (!transition) throw new Error('INVALID_BOOKING_ACTION');
      const conflict = getBookingTransitionConflict(action, user.id, booking, {
        bookingStatus: booking.status,
        jobStatus: booking.job.status,
      });
      if (conflict) throw new Error(conflict);

      const updatedBooking = await tx.booking.updateMany({
        where: { id, status: transition.fromBooking },
        data: {
          status: transition.toBooking,
          ...(action === 'START_WORK' ? { startedAt: new Date() } : {}),
          ...(action === 'CONFIRM_COMPLETION' ? { completedAt: new Date() } : {}),
          ...(action === 'CANCEL' ? { cancellationReason: 'Cancelled by a booking participant.' } : {}),
        },
      });
      if (updatedBooking.count !== 1) throw new Error('BOOKING_STATE_CONFLICT');

      const updatedJob = await tx.jobRequest.updateMany({
        where: { id: booking.jobId, status: transition.fromJob },
        data: { status: transition.toJob },
      });
      if (updatedJob.count !== 1) throw new Error('BOOKING_STATE_CONFLICT');

      const recipientId = isCustomer ? booking.providerId : booking.customerId;
      const eventType = `BOOKING_${action}`;
      await tx.jobEvent.create({
        data: {
          jobId: booking.jobId,
          bookingId: booking.id,
          actorId: user.id,
          eventType,
          fromStatus: transition.fromJob,
          toStatus: transition.toJob,
        },
      });
      await tx.auditLog.create({
        data: { actorId: user.id, action: eventType, entityType: 'Booking', entityId: booking.id },
      });
      await tx.notification.create({
        data: {
          userId: recipientId,
          title: action === 'START_WORK' ? 'Work has started'
            : action === 'REQUEST_COMPLETION' ? 'Work is ready for review'
              : action === 'CONFIRM_COMPLETION' ? 'Job completed'
                : 'Booking cancelled',
          body: action === 'START_WORK' ? `Work has started on “${booking.job.title}”.`
            : action === 'REQUEST_COMPLETION' ? `The provider marked “${booking.job.title}” as ready for review.`
              : action === 'CONFIRM_COMPLETION' ? `“${booking.job.title}” has been marked complete.`
                : `The booking for “${booking.job.title}” was cancelled.`,
          href: `/jobs/${booking.jobId}`,
        },
      });
      return { status: transition.toBooking };
    });

    return NextResponse.json(result);
  } catch (error) {
    const code = error instanceof Error ? error.message : 'UNKNOWN';
    const status = code === 'BOOKING_NOT_FOUND' ? 404 : code === 'FORBIDDEN' ? 403 : code === 'BOOKING_STATE_CONFLICT' ? 409 : 500;
    if (status === 500) console.error('booking_transition_error', code);
    return NextResponse.json({ error: status === 500 ? 'Unable to update this booking.' : code.replaceAll('_', ' ').toLowerCase() }, { status });
  }
}
