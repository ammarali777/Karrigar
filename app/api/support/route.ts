import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const supportReportSchema = z.object({
  subject: z.string().trim().min(5).max(160),
  description: z.string().trim().min(15).max(3000),
  bookingId: z.string().trim().min(1).max(64).optional().or(z.literal('')),
});

export async function POST(request: Request) {
  const actor = await getSession();
  if (!actor) return NextResponse.json({ error: 'Please log in to report an issue.' }, { status: 401 });
  if (actor.role !== 'CUSTOMER' && actor.role !== 'PROVIDER') {
    return NextResponse.json({ error: 'Customer or provider access is required.' }, { status: 403 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Report details could not be read.' }, { status: 400 });
  }
  const parsed = supportReportSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Enter valid report details.' }, { status: 400 });

  const bookingId = parsed.data.bookingId || null;
  if (bookingId) {
    try {
      const booking = await prisma.booking.findFirst({
        where: { id: bookingId, OR: [{ customerId: actor.id }, { providerId: actor.id }] },
        select: { id: true },
      });
      if (!booking) return NextResponse.json({ error: 'That booking is not associated with your account.' }, { status: 403 });
    } catch (error) {
      console.error('support_booking_lookup_error', error instanceof Error ? error.message : 'unknown');
      return NextResponse.json({ error: 'The report could not be submitted right now.' }, { status: 503 });
    }
  }

  try {
    const report = await prisma.$transaction(async transaction => {
      const created = await transaction.supportCase.create({
        data: {
          openedById: actor.id,
          bookingId,
          subject: parsed.data.subject,
          description: parsed.data.description,
        },
        select: { id: true },
      });
      await transaction.auditLog.create({
        data: {
          actorId: actor.id,
          action: 'SUPPORT_CASE_SUBMITTED',
          entityType: 'SUPPORT_CASE',
          entityId: created.id,
          metadata: { bookingId },
        },
      });
      return created;
    });
    return NextResponse.json({ ok: true, caseId: report.id }, { status: 201 });
  } catch (error) {
    console.error('support_case_create_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Your report could not be submitted. Please try again.' }, { status: 500 });
  }
}
