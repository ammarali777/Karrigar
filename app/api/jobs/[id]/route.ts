import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const job = await prisma.jobRequest.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        city: true,
        area: true,
        urgency: true,
        status: true,
        jobType: true,
        workerCount: true,
        budgetMinPaisa: true,
        budgetMaxPaisa: true,
        publishedAt: true,
        createdAt: true,
        expiresAt: true,
        customerId: true,
        category: { select: { name: true, slug: true } },
        _count: { select: { offers: { where: { status: { in: ['ACTIVE', 'COUNTERED', 'ACCEPTED'] } } } } },
      },
    });
    if (!job) return NextResponse.json({ error: 'Job not found.' }, { status: 404 });

    const session = await getSession();
    const acceptingOffers = ['PUBLISHED', 'RECEIVING_OFFERS'].includes(job.status)
      && (!job.expiresAt || job.expiresAt > new Date());
    const isCustomer = session?.id === job.customerId;
    const hasOffer = !acceptingOffers && session
      ? await prisma.offer.findFirst({ where: { jobId: id, providerId: session.id }, select: { id: true } })
      : null;
    if (!acceptingOffers && !isCustomer && !hasOffer) {
      return NextResponse.json({ error: 'Job not found or no longer available.' }, { status: 404 });
    }

    return NextResponse.json({
      job: {
        id: job.id,
        title: job.title,
        category: job.category.name,
        categorySlug: job.category.slug,
        description: job.description,
        city: job.city,
        area: job.area,
        urgency: job.urgency.replaceAll('_', ' ').toLowerCase(),
        status: job.status,
        jobType: job.jobType,
        workerCount: job.workerCount,
        applicants: job._count.offers,
        posted: job.publishedAt?.toISOString() ?? job.createdAt.toISOString(),
        expiresAt: job.expiresAt?.toISOString() ?? null,
        budgetMinPaisa: job.budgetMinPaisa,
        budgetMaxPaisa: job.budgetMaxPaisa,
        canAcceptOffers: acceptingOffers,
      },
    });
  } catch (error) {
    console.error('job_detail_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to load this job right now.' }, { status: 503 });
  }
}
