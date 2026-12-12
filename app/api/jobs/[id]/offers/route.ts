import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { offerSchema } from '@/lib/validation';
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });
  if (user.role !== 'PROVIDER') return NextResponse.json({ error: 'Only providers can submit offers.' }, { status: 403 });

  try {
    const { id } = await params;
    const parsed = offerSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid offer.' }, { status: 400 });
    const job = await prisma.jobRequest.findUnique({ where: { id }, include: { category: { select: { active: true } } } });
    if (!job || !job.category.active || !['PUBLISHED', 'RECEIVING_OFFERS'].includes(job.status) || (job.expiresAt && job.expiresAt <= new Date())) {
      return NextResponse.json({ error: 'This job is no longer accepting offers.' }, { status: 409 });
    }
    if (job.customerId === user.id) return NextResponse.json({ error: 'You cannot offer on your own job.' }, { status: 403 });
    const profile = await prisma.providerProfile.findUnique({ where: { userId: user.id }, include: { skills: true } });
    if (!profile || !profile.available) {
      return NextResponse.json({ error: 'Complete your provider profile and set availability before offering.' }, { status: 403 });
    }
    if (profile.verificationStatus !== 'VERIFIED') {
      return NextResponse.json({ error: 'Provider verification is required before submitting offers in this MVP.' }, { status: 403 });
    }
    if (!profile.skills.some(skill => skill.categoryId === job.categoryId)) {
      return NextResponse.json({ error: 'Add this trade to your provider skills before submitting an offer.' }, { status: 403 });
    }

    const values = parsed.data;
    const result = await prisma.$transaction(async tx => {
      const existing = await tx.offer.findUnique({
        where: { jobId_providerId: { jobId: id, providerId: user.id } },
      });
      if (existing) throw new Error('OFFER_ALREADY_EXISTS');

      const updatedJob = await tx.jobRequest.updateMany({
        where: { id, status: { in: ['PUBLISHED', 'RECEIVING_OFFERS'] } },
        data: { status: 'RECEIVING_OFFERS' },
      });
      if (updatedJob.count !== 1) throw new Error('JOB_NOT_OPEN');

      const offer = await tx.offer.create({
        data: {
          jobId: id,
          providerId: user.id,
          expiresAt: new Date(Date.now() + 72 * 60 * 60 * 1000),
          revisions: {
            create: {
              revision: 1,
              totalPaisa: values.totalPkr * 100,
              laborPaisa: values.laborPkr * 100,
              materialsPaisa: values.materialsPkr * 100,
              transportPaisa: values.transportPkr * 100,
              scopeIncluded: values.scopeIncluded,
              scopeExcluded: values.scopeExcluded,
              durationHours: values.durationHours,
              workerCount: values.workerCount,
              createdById: user.id,
            },
          },
        },
      });
      await tx.conversation.upsert({
        where: { jobId_providerId: { jobId: id, providerId: user.id } },
        create: { jobId: id, customerId: job.customerId, providerId: user.id },
        update: {},
      });
      await tx.notification.create({
        data: {
          userId: job.customerId,
          title: 'New offer received',
          body: `A provider submitted an offer for “${job.title}”.`,
          href: `/offers/${offer.id}`,
        },
      });
      await tx.auditLog.create({
        data: { actorId: user.id, action: 'OFFER_CREATED', entityType: 'Offer', entityId: offer.id, metadata: { revision: 1 } },
      });
      return offer;
    });

    return NextResponse.json({ offerId: result.id, status: result.status }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : '';
    if (code === 'OFFER_ALREADY_EXISTS' || code === 'JOB_NOT_OPEN') {
      return NextResponse.json({ error: 'This job or offer changed. Refresh before trying again.' }, { status: 409 });
    }
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'An offer already exists for this job. Open it to continue the negotiation.' }, { status: 409 });
    }
    console.error('offer_create_error', code || 'unknown');
    return NextResponse.json({ error: 'Unable to submit offer. Please try again.' }, { status: 500 });
  }
}
