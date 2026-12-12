import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { jobDraftSchema } from '@/lib/validation';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const job = await prisma.jobRequest.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        requiredSkills: true,
        additionalRequirements: true,
        scheduledAt: true,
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
        subcategory: { select: { name: true } },
        attachments: { select: { id: true, contentType: true }, orderBy: { createdAt: 'asc' } },
        _count: { select: { offers: { where: { status: { in: ['ACTIVE', 'COUNTERED', 'ACCEPTED'] } } } } },
      },
    });
    if (!job) return NextResponse.json({ error: 'Job not found.' }, { status: 404 });

    const session = await getSession();
    const acceptingOffers = ['PUBLISHED', 'RECEIVING_OFFERS'].includes(job.status)
      && (!job.expiresAt || job.expiresAt > new Date());
    const isCustomer = session?.id === job.customerId;
    const providerProfile = session?.role === 'PROVIDER'
      ? await prisma.providerProfile.findFirst({
        where: {
          userId: session.id,
          available: true,
          verificationStatus: 'VERIFIED',
          user: { is: { status: 'ACTIVE' } },
          skills: { some: { category: { is: { slug: job.category.slug, active: true } } } },
        },
        select: { id: true },
      })
      : null;
    const hasOffer = !acceptingOffers && session
      ? await prisma.offer.findFirst({ where: { jobId: id, providerId: session.id }, select: { id: true } })
      : null;
    if (job.status === 'DRAFT' && !isCustomer) {
      return NextResponse.json({ error: 'Job not found or no longer available.' }, { status: 404 });
    }
    if (acceptingOffers && !isCustomer && !providerProfile) {
      return NextResponse.json({ error: 'A verified provider with a matching service is required to view this job.' }, { status: session ? 403 : 401 });
    }
    if (!acceptingOffers && !isCustomer && !hasOffer) {
      return NextResponse.json({ error: 'Job not found or no longer available.' }, { status: 404 });
    }

    return NextResponse.json({
      job: {
        id: job.id,
        title: job.title,
        category: job.category.name,
        categorySlug: job.category.slug,
        subcategory: job.subcategory?.name ?? null,
        description: job.description,
        requiredSkills: job.requiredSkills,
        additionalRequirements: job.additionalRequirements,
        scheduledAt: job.scheduledAt?.toISOString() ?? null,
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
        canAcceptOffers: acceptingOffers && Boolean(providerProfile) && !isCustomer,
        photos: job.attachments.map(attachment => ({
          id: attachment.id,
          url: `/api/jobs/${job.id}/attachments/${attachment.id}`,
        })),
      },
    });
  } catch (error) {
    console.error('job_detail_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to load this job right now.' }, { status: 503 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in to save this job.' }, { status: 401 });
  if (user.role !== 'CUSTOMER') return NextResponse.json({ error: 'A customer account is required to edit a job.' }, { status: 403 });

  const parsed = jobDraftSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid draft details.' }, { status: 400 });
  }

  try {
    const { id } = await params;
    const existing = await prisma.jobRequest.findUnique({
      where: { id },
      include: { category: { select: { id: true, slug: true, active: true } } },
    });
    if (!existing || existing.customerId !== user.id) {
      return NextResponse.json({ error: 'Draft not found.' }, { status: 404 });
    }
    if (existing.status !== 'DRAFT') {
      return NextResponse.json({ error: 'Only unpublished drafts can be edited.' }, { status: 409 });
    }

    const values = parsed.data;
    const category = values.categorySlug
      ? await prisma.category.findUnique({ where: { slug: values.categorySlug } })
      : existing.category;
    if (!category || !category.active) {
      return NextResponse.json({ error: 'This category is not currently available.' }, { status: 400 });
    }
    const subcategoryId = values.subcategoryId === undefined
      ? existing.subcategoryId
      : values.subcategoryId || null;
    if (subcategoryId) {
      const subcategory = await prisma.subcategory.findFirst({
        where: { id: subcategoryId, categoryId: category.id, active: true },
        select: { id: true },
      });
      if (!subcategory) return NextResponse.json({ error: 'Choose an active subcategory for this service.' }, { status: 400 });
    }

    await prisma.$transaction(async tx => {
      const updated = await tx.jobRequest.updateMany({
        where: { id, customerId: user.id, status: 'DRAFT' },
        data: {
          categoryId: category.id,
          subcategoryId,
          ...(values.title !== undefined ? { title: values.title } : {}),
          ...(values.description !== undefined ? { description: values.description } : {}),
          ...(values.requiredSkills !== undefined
            ? { requiredSkills: values.requiredSkills.map(skill => skill.trim().toLocaleLowerCase()) }
            : {}),
          ...(values.additionalRequirements !== undefined
            ? { additionalRequirements: values.additionalRequirements || null }
            : {}),
          ...(values.city !== undefined ? { city: values.city } : {}),
          ...(values.area !== undefined ? { area: values.area } : {}),
          ...(values.urgency !== undefined ? { urgency: values.urgency } : {}),
          ...(values.jobType !== undefined ? { jobType: values.jobType } : {}),
          ...(values.workerCount !== undefined ? { workerCount: values.workerCount } : {}),
          ...(values.budgetMinPkr !== undefined ? { budgetMinPaisa: values.budgetMinPkr === null ? null : values.budgetMinPkr * 100 } : {}),
          ...(values.budgetMaxPkr !== undefined ? { budgetMaxPaisa: values.budgetMaxPkr === null ? null : values.budgetMaxPkr * 100 } : {}),
          ...(values.preferredCompletionDate !== undefined ? { scheduledAt: values.preferredCompletionDate } : {}),
          ...(values.materialsResponsibility !== undefined ? { materialsResponsibility: values.materialsResponsibility } : {}),
          ...(values.toolsResponsibility !== undefined ? { toolsResponsibility: values.toolsResponsibility } : {}),
        },
      });
      if (updated.count !== 1) throw new Error('DRAFT_CHANGED');
      await tx.jobEvent.create({
        data: { jobId: id, actorId: user.id, eventType: 'JOB_DRAFT_UPDATED', toStatus: 'DRAFT' },
      });
    });
    return NextResponse.json({ job: { id, status: 'DRAFT' } });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'UNKNOWN';
    if (code === 'DRAFT_CHANGED') {
      return NextResponse.json({ error: 'This draft changed or was published. Refresh before editing.' }, { status: 409 });
    }
    console.error('job_draft_update_error', code);
    return NextResponse.json({ error: 'Unable to save this draft right now.' }, { status: 500 });
  }
}
