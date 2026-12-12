import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { jobDraftSchema, jobSchema, jobSearchSchema } from '@/lib/validation';

const pageSize = 12;

export async function GET(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in to discover jobs.' }, { status: 401 });
  if (user.role !== 'PROVIDER') {
    return NextResponse.json({ error: 'A provider workspace is required to discover jobs.' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const rawFilters = Object.fromEntries(
    [...searchParams.entries()].filter(([, value]) => value.trim() !== ''),
  );
  const parsed = jobSearchSchema.safeParse(rawFilters);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid job filters.' }, { status: 400 });
  }

  const filters = parsed.data;
  const profile = await prisma.providerProfile.findFirst({
    where: {
      userId: user.id,
      available: true,
      verificationStatus: 'VERIFIED',
      user: { is: { status: 'ACTIVE' } },
    },
    select: { skills: { select: { categoryId: true } } },
  });
  if (!profile) {
    return NextResponse.json({ error: 'A verified, available provider profile is required to discover jobs.' }, { status: 403 });
  }
  const categoryIds = profile.skills.map(skill => skill.categoryId);
  const and: Prisma.JobRequestWhereInput[] = [];
  if (filters.query) {
    and.push({
      OR: [
        { title: { contains: filters.query, mode: 'insensitive' } },
        { description: { contains: filters.query, mode: 'insensitive' } },
        { area: { contains: filters.query, mode: 'insensitive' } },
        { category: { is: { name: { contains: filters.query, mode: 'insensitive' } } } },
      ],
    });
  }
  if (filters.minBudgetPkr !== undefined) {
    const minPaisa = filters.minBudgetPkr * 100;
    and.push({
      OR: [
        { budgetMaxPaisa: { gte: minPaisa } },
        { budgetMaxPaisa: null, budgetMinPaisa: { gte: minPaisa } },
      ],
    });
  }
  if (filters.maxBudgetPkr !== undefined) {
    const maxPaisa = filters.maxBudgetPkr * 100;
    and.push({
      OR: [
        { budgetMinPaisa: { lte: maxPaisa } },
        { budgetMinPaisa: null, budgetMaxPaisa: { lte: maxPaisa } },
      ],
    });
  }
  if (filters.requiredSkill) {
    and.push({ requiredSkills: { has: filters.requiredSkill.toLocaleLowerCase() } });
  }
  const where: Prisma.JobRequestWhereInput = {
    status: { in: ['PUBLISHED', 'RECEIVING_OFFERS'] },
    OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    ...(filters.city ? { city: filters.city } : {}),
    categoryId: { in: categoryIds },
    ...(filters.area ? { area: { contains: filters.area, mode: 'insensitive' as const } } : {}),
    category: { is: { active: true, ...(filters.category ? { slug: filters.category } : {}) } },
    ...(filters.urgency ? { urgency: filters.urgency } : {}),
    ...(and.length ? { AND: and } : {}),
  };

  try {
    const [total, jobs] = await Promise.all([
      prisma.jobRequest.count({ where }),
      prisma.jobRequest.findMany({
        where,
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
          budgetMinPaisa: true,
          budgetMaxPaisa: true,
          publishedAt: true,
          expiresAt: true,
          category: { select: { name: true, slug: true } },
          _count: { select: { offers: { where: { status: { in: ['ACTIVE', 'COUNTERED', 'ACCEPTED'] } } } } },
        },
        orderBy: filters.sort === 'RELEVANT'
          ? [{ urgency: 'desc' }, { publishedAt: 'desc' }, { createdAt: 'desc' }]
          : [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip: (filters.page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return NextResponse.json({
      jobs,
      pagination: { page: filters.page, pageSize, total, pageCount: Math.max(1, Math.ceil(total / pageSize)) },
    });
  } catch (error) {
    console.error('job_list_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to load jobs right now.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in to publish a job.' }, { status: 401 });
  if (user.role !== 'CUSTOMER') return NextResponse.json({ error: 'A customer account is required to publish a job.' }, { status: 403 });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Job details could not be read.' }, { status: 400 });
  }
  const intent = typeof raw === 'object' && raw !== null && 'intent' in raw ? raw.intent : 'publish';
  if (intent !== 'draft' && intent !== 'publish') {
    return NextResponse.json({ error: 'Choose whether to save a draft or publish the job.' }, { status: 400 });
  }
  if (intent === 'draft') {
    const parsedDraft = jobDraftSchema.safeParse(raw);
    if (!parsedDraft.success) {
      return NextResponse.json({ error: parsedDraft.error.issues[0]?.message || 'Invalid draft details.' }, { status: 400 });
    }

    try {
      const values = parsedDraft.data;
      const profile = await prisma.customerProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
      if (!profile) return NextResponse.json({ error: 'Complete your customer profile before saving a job.' }, { status: 403 });
      const category = values.categorySlug
        ? await prisma.category.findUnique({ where: { slug: values.categorySlug } })
        : await prisma.category.findFirst({ where: { active: true }, orderBy: { priority: 'asc' } });
      if (!category || !category.active) return NextResponse.json({ error: 'This category is not currently available.' }, { status: 400 });
      if (values.subcategoryId) {
        const subcategory = await prisma.subcategory.findFirst({
          where: { id: values.subcategoryId, categoryId: category.id, active: true },
          select: { id: true },
        });
        if (!subcategory) return NextResponse.json({ error: 'Choose an active subcategory for this service.' }, { status: 400 });
      }

      const draft = await prisma.jobRequest.create({
        data: {
          customerId: user.id,
          categoryId: category.id,
          subcategoryId: values.subcategoryId || null,
          title: values.title ?? '',
          description: values.description ?? '',
          requiredSkills: (values.requiredSkills ?? []).map(skill => skill.trim().toLocaleLowerCase()),
          additionalRequirements: values.additionalRequirements || null,
          scheduledAt: values.preferredCompletionDate,
          city: values.city ?? 'Islamabad',
          area: values.area ?? '',
          urgency: values.urgency ?? 'FLEXIBLE',
          jobType: values.jobType ?? 'SINGLE_PROVIDER',
          workerCount: values.workerCount ?? 1,
          budgetMinPaisa: values.budgetMinPkr == null ? null : values.budgetMinPkr * 100,
          budgetMaxPaisa: values.budgetMaxPkr == null ? null : values.budgetMaxPkr * 100,
          materialsResponsibility: values.materialsResponsibility ?? 'TO_AGREE',
          toolsResponsibility: values.toolsResponsibility ?? 'TO_AGREE',
          status: 'DRAFT',
          events: { create: { actorId: user.id, eventType: 'JOB_DRAFT_SAVED', toStatus: 'DRAFT' } },
        },
        select: { id: true, status: true },
      });
      return NextResponse.json({ job: draft }, { status: 201 });
    } catch (error) {
      console.error('job_draft_create_error', error instanceof Error ? error.message : 'unknown');
      return NextResponse.json({ error: 'Unable to save this draft. Please try again.' }, { status: 500 });
    }
  }

  const parsed = jobSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid job details.' }, { status: 400 });
  }

  try {
    const values = parsed.data;
    const [profile, category] = await Promise.all([
      prisma.customerProfile.findUnique({ where: { userId: user.id }, select: { id: true } }),
      prisma.category.findUnique({ where: { slug: values.categorySlug } }),
    ]);
    if (!profile) return NextResponse.json({ error: 'Complete your customer profile before posting a job.' }, { status: 403 });
    if (!category || !category.active) return NextResponse.json({ error: 'This category is not currently available.' }, { status: 400 });
    if (values.subcategoryId) {
      const subcategory = await prisma.subcategory.findFirst({
        where: { id: values.subcategoryId, categoryId: category.id, active: true },
        select: { id: true },
      });
      if (!subcategory) return NextResponse.json({ error: 'Choose an active subcategory for this service.' }, { status: 400 });
    }

    const job = await prisma.$transaction(async transaction => {
      const created = await transaction.jobRequest.create({
        data: {
          customerId: user.id,
          categoryId: category.id,
          subcategoryId: values.subcategoryId || null,
          title: values.title,
          description: values.description,
          requiredSkills: values.requiredSkills.map(skill => skill.trim().toLocaleLowerCase()),
          additionalRequirements: values.additionalRequirements || null,
          city: values.city,
          area: values.area,
          scheduledAt: values.preferredCompletionDate,
          urgency: values.urgency,
          jobType: values.jobType,
          workerCount: values.workerCount,
          budgetMinPaisa: values.budgetMinPkr === undefined ? null : values.budgetMinPkr * 100,
          budgetMaxPaisa: values.budgetMaxPkr === undefined ? null : values.budgetMaxPkr * 100,
          materialsResponsibility: values.materialsResponsibility,
          toolsResponsibility: values.toolsResponsibility,
          status: 'PUBLISHED',
          publishedAt: new Date(),
          expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          events: { create: { actorId: user.id, eventType: 'JOB_PUBLISHED', fromStatus: 'DRAFT', toStatus: 'PUBLISHED' } },
        },
        select: { id: true, title: true, status: true, category: { select: { name: true } } },
      });

      const matchingProviders = await transaction.providerProfile.findMany({
        where: {
          available: true,
          verificationStatus: 'VERIFIED',
          skills: { some: { categoryId: category.id } },
          user: { is: { status: 'ACTIVE', roleAssignments: { some: { role: 'PROVIDER' } } } },
        },
        select: { userId: true },
        take: 500,
      });
      const notificationRows = matchingProviders.filter(provider => provider.userId !== user.id).map(provider => ({
        userId: provider.userId,
        title: 'A matching job was posted',
        body: `A new ${category.name.toLowerCase()} job is available in ${values.city}.`,
        href: `/jobs/${created.id}`,
      }));
      if (notificationRows.length) {
        await transaction.notification.createMany({
          data: notificationRows,
        });
      }

      return created;
    });

    return NextResponse.json({
      job: { id: job.id, title: job.title, status: job.status, category: job.category.name },
    }, { status: 201 });
  } catch (error) {
    console.error('job_create_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to publish this job. Please try again.' }, { status: 500 });
  }
}
