import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const acceptSchema = z.object({ expectedRevision: z.coerce.number().int().positive() });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });
  if (user.role !== 'CUSTOMER') return NextResponse.json({ error: 'A customer workspace is required to accept offers.' }, { status: 403 });

  const parsed = acceptSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Reload the offer and confirm the current revision before accepting.' }, { status: 400 });
  }

  try {
    const { id } = await params;
    const booking = await prisma.$transaction(async tx => {
      const offer = await tx.offer.findUnique({
        where: { id },
        include: { job: true, revisions: { orderBy: { revision: 'desc' }, take: 1 } },
      });
      if (!offer) throw new Error('OFFER_NOT_FOUND');
      if (offer.job.customerId !== user.id) throw new Error('FORBIDDEN');
      if (!['PUBLISHED', 'RECEIVING_OFFERS'].includes(offer.job.status)) throw new Error('JOB_NOT_OPEN');
      if (offer.job.expiresAt && offer.job.expiresAt <= new Date()) throw new Error('JOB_NOT_OPEN');
      if (offer.status !== 'ACTIVE' && offer.status !== 'COUNTERED') throw new Error('OFFER_NOT_ACTIVE');
      if (offer.expiresAt && offer.expiresAt <= new Date()) throw new Error('OFFER_EXPIRED');
      if (offer.currentRevision !== parsed.data.expectedRevision) throw new Error('OFFER_REVISION_CONFLICT');
      const revision = offer.revisions[0];
      if (!revision || revision.revision !== parsed.data.expectedRevision) throw new Error('OFFER_REVISION_CONFLICT');

      const updatedJob = await tx.jobRequest.updateMany({
        where: { id: offer.jobId, status: { in: ['PUBLISHED', 'RECEIVING_OFFERS'] } },
        data: { status: 'BOOKED' },
      });
      if (updatedJob.count !== 1) throw new Error('JOB_NOT_OPEN');

      const accepted = await tx.offer.updateMany({
        where: {
          id,
          currentRevision: parsed.data.expectedRevision,
          status: { in: ['ACTIVE', 'COUNTERED'] },
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        data: { status: 'ACCEPTED' },
      });
      if (accepted.count !== 1) throw new Error('OFFER_REVISION_CONFLICT');

      const created = await tx.booking.create({
        data: {
          jobId: offer.jobId,
          offerId: offer.id,
          customerId: user.id,
          providerId: offer.providerId,
          agreedTotalPaisa: revision.totalPaisa,
          status: 'CONFIRMED',
          scheduledAt: revision.proposedStart,
        },
      });
      const competingOffers = await tx.offer.findMany({
        where: { jobId: offer.jobId, id: { not: offer.id }, status: { in: ['ACTIVE', 'COUNTERED'] } },
        select: { id: true, providerId: true },
      });
      await tx.offer.updateMany({
        where: { jobId: offer.jobId, id: { not: offer.id }, status: { in: ['ACTIVE', 'COUNTERED'] } },
        data: { status: 'REJECTED' },
      });
      if (competingOffers.length) {
        await tx.notification.createMany({
          data: competingOffers.map(competing => ({
            userId: competing.providerId,
            title: 'Offer not selected',
            body: `The customer chose another offer for “${offer.job.title}”.`,
            href: `/offers/${competing.id}`,
          })),
        });
      }
      await tx.jobEvent.create({
        data: {
          jobId: offer.jobId,
          bookingId: created.id,
          actorId: user.id,
          eventType: 'OFFER_ACCEPTED',
          fromStatus: offer.job.status,
          toStatus: 'BOOKED',
          metadata: { offerId: offer.id, revision: revision.revision },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'OFFER_ACCEPTED',
          entityType: 'Offer',
          entityId: offer.id,
          metadata: { revision: revision.revision },
        },
      });
      await tx.notification.create({
        data: {
          userId: offer.providerId,
          title: 'Your offer was accepted',
          body: `Your offer for “${offer.job.title}” was accepted.`,
          href: `/jobs/${offer.jobId}`,
        },
      });
      await tx.notification.create({
        data: {
          userId: user.id,
          title: 'Booking confirmed',
          body: `Your booking for “${offer.job.title}” is confirmed.`,
          href: `/dashboard`,
        },
      });
      return created;
    });

    return NextResponse.json({ bookingId: booking.id, status: booking.status }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'UNKNOWN';
    const status = code === 'FORBIDDEN' ? 403
      : code === 'OFFER_NOT_FOUND' ? 404
        : ['JOB_NOT_OPEN', 'OFFER_NOT_ACTIVE', 'OFFER_EXPIRED', 'OFFER_REVISION_CONFLICT'].includes(code) ? 409
          : 500;
    if (status === 500) console.error('offer_accept_error', code);
    return NextResponse.json({
      error: status === 500 ? 'Could not accept offer. Please try again.' : code.replaceAll('_', ' ').toLowerCase(),
      code,
    }, { status });
  }
}
