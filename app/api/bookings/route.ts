import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });
  if (user.role !== 'CUSTOMER' && user.role !== 'PROVIDER') {
    return NextResponse.json({ error: 'A customer or provider workspace is required.' }, { status: 403 });
  }

  try {
    const bookings = await prisma.booking.findMany({
      where: user.role === 'CUSTOMER' ? { customerId: user.id } : { providerId: user.id },
      select: {
        id: true,
        jobId: true,
        status: true,
        agreedTotalPaisa: true,
        currency: true,
        scheduledAt: true,
        startedAt: true,
        completedAt: true,
        createdAt: true,
        job: { select: { title: true, city: true, area: true } },
        customer: { select: { name: true } },
        provider: { select: { name: true } },
        reviews: { where: { authorId: user.id }, select: { id: true }, take: 1 },
        events: {
          select: { eventType: true, fromStatus: true, toStatus: true, createdAt: true },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    });

    return NextResponse.json({
      bookings: bookings.map(booking => ({
        id: booking.id,
        jobId: booking.jobId,
        title: booking.job.title,
        city: booking.job.city,
        area: booking.job.area,
        status: booking.status,
        amountPaisa: booking.agreedTotalPaisa,
        currency: booking.currency,
        scheduledAt: booking.scheduledAt?.toISOString() ?? null,
        startedAt: booking.startedAt?.toISOString() ?? null,
        completedAt: booking.completedAt?.toISOString() ?? null,
        createdAt: booking.createdAt.toISOString(),
        otherParty: user.role === 'CUSTOMER' ? booking.provider.name : booking.customer.name,
        reviewedByMe: booking.reviews.length > 0,
        events: booking.events.map(event => ({
          eventType: event.eventType,
          fromStatus: event.fromStatus,
          toStatus: event.toStatus,
          createdAt: event.createdAt.toISOString(),
        })),
      })),
    });
  } catch (error) {
    console.error('booking_list_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to load bookings right now.' }, { status: 503 });
  }
}
