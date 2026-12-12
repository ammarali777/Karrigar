import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });
  if (user.role !== 'CUSTOMER') return NextResponse.json({ error: 'Only customers can review completed work.' }, { status: 403 });
  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid review.' }, { status: 400 });

  try {
    const { id } = await params;
    const review = await prisma.$transaction(async tx => {
      const booking = await tx.booking.findUnique({
        where: { id },
        select: { id: true, jobId: true, customerId: true, providerId: true, status: true, job: { select: { title: true } } },
      });
      if (!booking) throw new Error('BOOKING_NOT_FOUND');
      if (booking.customerId !== user.id) throw new Error('FORBIDDEN');
      if (booking.status !== 'COMPLETED') throw new Error('BOOKING_NOT_COMPLETED');

      const [profile] = await tx.$queryRaw<Array<{ averageRating: number; reviewCount: number }>>`
        SELECT "averageRating", "reviewCount"
        FROM "ProviderProfile"
        WHERE "userId" = ${booking.providerId}
        FOR UPDATE
      `;
      if (!profile) throw new Error('PROVIDER_PROFILE_NOT_FOUND');

      const created = await tx.review.create({
        data: {
          bookingId: booking.id,
          authorId: user.id,
          targetId: booking.providerId,
          rating: parsed.data.rating,
          comment: parsed.data.comment || null,
        },
        select: { id: true, rating: true, comment: true, createdAt: true },
      });
      const aggregate = await tx.review.aggregate({
        where: { targetId: booking.providerId, booking: { is: { status: 'COMPLETED' } } },
        _avg: { rating: true },
        _count: { _all: true },
      });
      await tx.providerProfile.update({
        where: { userId: booking.providerId },
        data: {
          reviewCount: aggregate._count._all,
          averageRating: aggregate._avg.rating ?? 0,
        },
      });
      await tx.auditLog.create({
        data: { actorId: user.id, action: 'REVIEW_CREATED', entityType: 'Review', entityId: created.id },
      });
      await tx.notification.create({
        data: {
          userId: booking.providerId,
          title: 'You received a review',
          body: `A customer reviewed your completed work for “${booking.job.title}”.`,
          href: `/dashboard`,
        },
      });
      return created;
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'UNKNOWN';
    const status = code === 'BOOKING_NOT_FOUND' ? 404
      : code === 'FORBIDDEN' ? 403
        : code === 'BOOKING_NOT_COMPLETED' ? 409
          : code === 'PROVIDER_PROFILE_NOT_FOUND' ? 409
            : typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002' ? 409
              : 500;
    if (status === 500) console.error('review_create_error', code);
    const message = status === 409 && typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002'
      ? 'You have already reviewed this completed booking.'
      : status === 500 ? 'Unable to submit your review.'
        : code.replaceAll('_', ' ').toLowerCase();
    return NextResponse.json({ error: message }, { status });
  }
}
