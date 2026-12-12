import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { jobSchema } from '@/lib/validation';

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in to publish this job.' }, { status: 401 });
  if (user.role !== 'CUSTOMER') {
    return NextResponse.json({ error: 'A customer account is required to publish a job.' }, { status: 403 });
  }

  try {
    const { id } = await params;
    const job = await prisma.jobRequest.findUnique({
      where: { id },
      include: { category: { select: { id: true, slug: true, name: true, active: true } } },
    });
    if (!job || job.customerId !== user.id) return NextResponse.json({ error: 'Draft not found.' }, { status: 404 });
    if (job.status !== 'DRAFT') return NextResponse.json({ error: 'Only unpublished drafts can be published.' }, { status: 409 });
    if (!job.category.active) return NextResponse.json({ error: 'This category is not currently available.' }, { status: 400 });

    const parsed = jobSchema.safeParse({
      categorySlug: job.category.slug,
      subcategoryId: job.subcategoryId ?? '',
      title: job.title,
      description: job.description,
      requiredSkills: job.requiredSkills,
      additionalRequirements: job.additionalRequirements ?? '',
      preferredCompletionDate: job.scheduledAt ?? undefined,
      city: job.city,
      area: job.area,
      urgency: job.urgency,
      jobType: job.jobType,
      workerCount: job.workerCount,
      budgetMinPkr: job.budgetMinPaisa === null ? undefined : job.budgetMinPaisa / 100,
      budgetMaxPkr: job.budgetMaxPaisa === null ? undefined : job.budgetMaxPaisa / 100,
      materialsResponsibility: job.materialsResponsibility,
      toolsResponsibility: job.toolsResponsibility,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Complete all required job details before publishing.' }, { status: 400 });
    }
    if (job.subcategoryId) {
      const subcategory = await prisma.subcategory.findFirst({
        where: { id: job.subcategoryId, categoryId: job.categoryId, active: true },
        select: { id: true },
      });
      if (!subcategory) return NextResponse.json({ error: 'Choose an active subcategory before publishing.' }, { status: 400 });
    }

    const published = await prisma.$transaction(async tx => {
      const updated = await tx.jobRequest.updateMany({
        where: { id, customerId: user.id, status: 'DRAFT' },
        data: {
          status: 'PUBLISHED',
          publishedAt: new Date(),
          expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      });
      if (updated.count !== 1) throw new Error('DRAFT_CHANGED');

      const providers = await tx.providerProfile.findMany({
        where: {
          available: true,
          verificationStatus: 'VERIFIED',
          skills: { some: { categoryId: job.categoryId } },
          user: { is: { status: 'ACTIVE', roleAssignments: { some: { role: 'PROVIDER' } } } },
        },
        select: { userId: true },
        take: 500,
      });
      if (providers.length) {
        await tx.notification.createMany({
          data: providers.filter(provider => provider.userId !== user.id).map(provider => ({
            userId: provider.userId,
            title: 'A matching job was posted',
            body: `A new ${job.category.name.toLowerCase()} job is available in ${job.city}.`,
            href: `/jobs/${job.id}`,
          })),
        });
      }
      await tx.jobEvent.create({
        data: { jobId: id, actorId: user.id, eventType: 'JOB_PUBLISHED', fromStatus: 'DRAFT', toStatus: 'PUBLISHED' },
      });
      return { id, title: job.title, status: 'PUBLISHED' };
    });
    return NextResponse.json({ job: published }, { status: 200 });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'UNKNOWN';
    if (code === 'DRAFT_CHANGED') {
      return NextResponse.json({ error: 'This draft changed or was already published. Refresh and try again.' }, { status: 409 });
    }
    console.error('job_publish_error', code);
    return NextResponse.json({ error: 'Unable to publish this job right now.' }, { status: 500 });
  }
}
