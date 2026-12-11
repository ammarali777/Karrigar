import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });
  if (user.role !== 'CUSTOMER' && user.role !== 'PROVIDER') {
    return NextResponse.json({ error: 'Only offer participants can view offers.' }, { status: 403 });
  }

  try {
    const offers = await prisma.offer.findMany({
      where: user.role === 'PROVIDER' ? { providerId: user.id } : { job: { customerId: user.id } },
      include: {
        job: { select: { id: true, title: true, status: true, currency: true } },
        provider: { select: { name: true } },
        revisions: { orderBy: { revision: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({
      offers: offers.map(offer => ({
        id: offer.id,
        status: offer.status,
        currentRevision: offer.currentRevision,
        expiresAt: offer.expiresAt,
        updatedAt: offer.updatedAt,
        job: offer.job,
        provider: offer.provider,
        latestRevision: offer.revisions[0] ? { totalPaisa: offer.revisions[0].totalPaisa } : null,
      })),
    });
  } catch (error) {
    console.error('offer_list_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to load offers right now.' }, { status: 503 });
  }
}
