import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getCounterOfferConflict } from '@/lib/offers';
import { prisma } from '@/lib/prisma';
import { counterOfferSchema } from '@/lib/validation';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });

  try {
    const { id } = await params;
    const offer = await prisma.offer.findUnique({
      where: { id },
      include: {
        job: { select: { id: true, title: true, status: true, customerId: true, currency: true } },
        provider: { select: { name: true } },
        revisions: { orderBy: { revision: 'asc' } },
      },
    });
    if (!offer) return NextResponse.json({ error: 'Offer not found.' }, { status: 404 });
    if (offer.job.customerId !== user.id && offer.providerId !== user.id) {
      return NextResponse.json({ error: 'You do not have access to this offer.' }, { status: 403 });
    }

    const actors = await prisma.user.findMany({
      where: { id: { in: [...new Set(offer.revisions.map(revision => revision.createdById))] } },
      select: { id: true, name: true, role: true },
    });
    const actorById = new Map(actors.map(actor => [actor.id, { name: actor.name, role: actor.role }]));
    const latestRevision = offer.revisions[offer.revisions.length - 1];
    const now = new Date();

    return NextResponse.json({
      offer: {
        id: offer.id,
        status: offer.status,
        currentRevision: offer.currentRevision,
        expiresAt: offer.expiresAt,
        job: { id: offer.job.id, title: offer.job.title, status: offer.job.status, currency: offer.job.currency },
        provider: offer.provider,
        revisions: offer.revisions.map(revision => ({
          id: revision.id,
          revision: revision.revision,
          totalPaisa: revision.totalPaisa,
          laborPaisa: revision.laborPaisa,
          materialsPaisa: revision.materialsPaisa,
          transportPaisa: revision.transportPaisa,
          scopeIncluded: revision.scopeIncluded,
          scopeExcluded: revision.scopeExcluded,
          durationHours: revision.durationHours,
          workerCount: revision.workerCount,
          createdAt: revision.createdAt,
          createdBy: actorById.get(revision.createdById) ?? { name: 'Account unavailable', role: null },
        })),
        actions: {
          canWithdraw: Boolean(
            user.id === offer.providerId &&
            (offer.status === 'ACTIVE' || offer.status === 'COUNTERED') &&
            ['PUBLISHED', 'RECEIVING_OFFERS'].includes(offer.job.status) &&
            (!offer.expiresAt || offer.expiresAt > now),
          ),
          canCounter: Boolean(
            latestRevision &&
            latestRevision.revision === offer.currentRevision &&
            (offer.status === 'ACTIVE' || offer.status === 'COUNTERED') &&
            ['PUBLISHED', 'RECEIVING_OFFERS'].includes(offer.job.status) &&
            (!offer.expiresAt || offer.expiresAt > now) &&
            latestRevision.createdById !== user.id,
          ),
          canAccept: Boolean(
            user.role === 'CUSTOMER' &&
            user.id === offer.job.customerId &&
            latestRevision &&
            latestRevision.revision === offer.currentRevision &&
            (offer.status === 'ACTIVE' || offer.status === 'COUNTERED') &&
            ['PUBLISHED', 'RECEIVING_OFFERS'].includes(offer.job.status) &&
            (!offer.expiresAt || offer.expiresAt > now),
          ),
        },
      },
    });
  } catch (error) {
    console.error('offer_detail_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to load this offer right now.' }, { status: 503 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });
  if (user.role !== 'PROVIDER') {
    return NextResponse.json({ error: 'Only providers can withdraw their own offers.' }, { status: 403 });
  }

  try {
    const { id } = await params;
    await prisma.$transaction(async tx => {
      const offer = await tx.offer.findUnique({
        where: { id },
        select: {
          id: true,
          jobId: true,
          providerId: true,
          status: true,
          expiresAt: true,
          job: { select: { title: true, customerId: true, status: true } },
        },
      });
      if (!offer) throw new Error('OFFER_NOT_FOUND');
      if (offer.providerId !== user.id) throw new Error('FORBIDDEN');
      if (!['PUBLISHED', 'RECEIVING_OFFERS'].includes(offer.job.status)) throw new Error('JOB_NOT_OPEN');
      if (offer.status !== 'ACTIVE' && offer.status !== 'COUNTERED') throw new Error('OFFER_NOT_ACTIVE');
      if (offer.expiresAt && offer.expiresAt <= new Date()) throw new Error('OFFER_EXPIRED');

      const changed = await tx.offer.updateMany({
        where: {
          id,
          providerId: user.id,
          status: { in: ['ACTIVE', 'COUNTERED'] },
          job: { is: { status: { in: ['PUBLISHED', 'RECEIVING_OFFERS'] } } },
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        data: { status: 'WITHDRAWN' },
      });
      if (changed.count !== 1) throw new Error('OFFER_CHANGED');
      await tx.notification.create({
        data: {
          userId: offer.job.customerId,
          title: 'An offer was withdrawn',
          body: `A provider withdrew their offer for “${offer.job.title}”.`,
          href: `/offers/${offer.id}`,
        },
      });
      await tx.auditLog.create({
        data: { actorId: user.id, action: 'OFFER_WITHDRAWN', entityType: 'Offer', entityId: offer.id },
      });
    });
    return NextResponse.json({ status: 'WITHDRAWN' });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'UNKNOWN';
    const status = code === 'OFFER_NOT_FOUND' ? 404
      : code === 'FORBIDDEN' ? 403
        : ['JOB_NOT_OPEN', 'OFFER_NOT_ACTIVE', 'OFFER_EXPIRED', 'OFFER_CHANGED'].includes(code) ? 409
          : 500;
    if (status === 500) console.error('offer_withdraw_error', code);
    return NextResponse.json({
      error: status === 500 ? 'Unable to withdraw this offer right now.' : code.replaceAll('_', ' ').toLowerCase(),
    }, { status });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });
  if (user.role !== 'CUSTOMER' && user.role !== 'PROVIDER') {
    return NextResponse.json({ error: 'Only offer participants can make a counteroffer.' }, { status: 403 });
  }

  try {
    const { id } = await params;
    const parsed = counterOfferSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid counteroffer.' }, { status: 400 });
    }
    const values = parsed.data;
    const result = await prisma.$transaction(async tx => {
      const offer = await tx.offer.findUnique({
        where: { id },
        include: { job: true, revisions: { orderBy: { revision: 'desc' }, take: 1 } },
      });
      if (!offer) throw new Error('OFFER_NOT_FOUND');
      if (offer.providerId !== user.id && offer.job.customerId !== user.id) throw new Error('FORBIDDEN');
      const latestRevision = offer.revisions[0];
      if (!latestRevision) throw new Error('OFFER_HAS_NO_REVISION');

      const conflict = getCounterOfferConflict({
        status: offer.status,
        jobStatus: offer.job.status,
        currentRevision: offer.currentRevision,
        latestRevision: latestRevision.revision,
        latestCreatedById: latestRevision.createdById,
        expiresAt: offer.expiresAt,
      }, user.id, values.expectedRevision);
      if (conflict) throw new Error(conflict);

      const revision = values.expectedRevision + 1;
      const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);
      const openJob = await tx.jobRequest.updateMany({
        where: { id: offer.jobId, status: { in: ['PUBLISHED', 'RECEIVING_OFFERS'] } },
        data: { status: 'RECEIVING_OFFERS' },
      });
      if (openJob.count !== 1) throw new Error('JOB_NOT_OPEN');

      const changed = await tx.offer.updateMany({
        where: {
          id,
          currentRevision: values.expectedRevision,
          status: { in: ['ACTIVE', 'COUNTERED'] },
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        data: { currentRevision: revision, status: 'COUNTERED', expiresAt },
      });
      if (changed.count !== 1) throw new Error('OFFER_REVISION_CONFLICT');

      const newRevision = await tx.offerRevision.create({
        data: {
          offerId: id,
          revision,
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
      });
      await tx.notification.create({
        data: {
          userId: user.id === offer.providerId ? offer.job.customerId : offer.providerId,
          title: 'Counteroffer received',
          body: `A new counteroffer was made for “${offer.job.title}”.`,
          href: `/offers/${offer.id}`,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: 'OFFER_COUNTERED',
          entityType: 'Offer',
          entityId: offer.id,
          metadata: { revision, previousRevision: values.expectedRevision },
        },
      });
      return { revision: newRevision.revision, status: 'COUNTERED' };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : '';
    const statuses: Record<string, number> = {
      FORBIDDEN: 403,
      OFFER_NOT_FOUND: 404,
      OFFER_HAS_NO_REVISION: 409,
      OFFER_REVISION_CONFLICT: 409,
      OFFER_NOT_ACTIVE: 409,
      JOB_NOT_OPEN: 409,
      OFFER_EXPIRED: 409,
      WAITING_FOR_OTHER_PARTY: 409,
    };
    const status = statuses[code];
    if (status) {
      const messages: Record<string, string> = {
        FORBIDDEN: 'You do not have access to this offer.',
        OFFER_NOT_FOUND: 'Offer not found.',
        OFFER_HAS_NO_REVISION: 'This offer has no revision to respond to.',
        OFFER_REVISION_CONFLICT: 'A newer revision was saved. Review the refreshed history before responding.',
        OFFER_NOT_ACTIVE: 'This offer is no longer active.',
        JOB_NOT_OPEN: 'This job is no longer open for negotiation.',
        OFFER_EXPIRED: 'This offer has expired.',
        WAITING_FOR_OTHER_PARTY: 'The other participant must respond before you can make another counteroffer.',
      };
      return NextResponse.json({
        error: messages[code],
        code,
      }, { status });
    }
    console.error('offer_counter_error', code || 'unknown');
    return NextResponse.json({ error: 'Unable to submit counteroffer. Please try again.' }, { status: 500 });
  }
}
