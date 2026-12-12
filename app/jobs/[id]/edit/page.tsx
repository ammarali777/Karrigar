import { notFound, redirect } from 'next/navigation';
import { JobForm } from '@/components/job-form';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function EditDraftPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) redirect('/login?next=/dashboard');
  if (user.role !== 'CUSTOMER') redirect('/dashboard');
  const { id } = await params;
  const job = await prisma.jobRequest.findUnique({
    where: { id },
    select: {
      id: true,
      customerId: true,
      status: true,
      category: { select: { slug: true } },
      subcategoryId: true,
      title: true,
      description: true,
      requiredSkills: true,
      additionalRequirements: true,
      scheduledAt: true,
      city: true,
      area: true,
      urgency: true,
      jobType: true,
      workerCount: true,
      budgetMinPaisa: true,
      budgetMaxPaisa: true,
      materialsResponsibility: true,
      toolsResponsibility: true,
      _count: { select: { attachments: true } },
    },
  });
  if (!job || job.customerId !== user.id || job.status !== 'DRAFT') notFound();

  const categories = await prisma.category.findMany({
    where: { active: true },
    orderBy: [{ priority: 'asc' }, { name: 'asc' }],
    select: {
      id: true,
      slug: true,
      name: true,
      subcategories: { where: { active: true }, orderBy: { name: 'asc' }, select: { id: true, name: true } },
    },
  });

  return (
    <main className="container" style={{ maxWidth: 850, padding: '48px 0 72px' }}>
      <div className="eyebrow">Unpublished job</div>
      <h1 style={{ fontSize: 'clamp(32px,5vw,44px)', letterSpacing: '-1.5px', color: 'var(--navy)', margin: '10px 0' }}>Edit your draft</h1>
      <p className="muted" style={{ lineHeight: 1.7 }}>Only you can see this draft. Review all details before publishing it to verified providers.</p>
      <JobForm
        categories={categories}
        draftId={job.id}
        existingPhotoCount={job._count.attachments}
        initialValues={{
          categorySlug: job.category.slug,
          subcategoryId: job.subcategoryId ?? '',
          title: job.title,
          description: job.description,
          requiredSkills: job.requiredSkills.join(', '),
          additionalRequirements: job.additionalRequirements ?? '',
          preferredCompletionDate: job.scheduledAt?.toISOString().slice(0, 10) ?? '',
          city: job.city,
          area: job.area,
          urgency: job.urgency,
          jobType: job.jobType,
          workerCount: String(job.workerCount),
          budgetMinPkr: job.budgetMinPaisa === null ? '' : String(job.budgetMinPaisa / 100),
          budgetMaxPkr: job.budgetMaxPaisa === null ? '' : String(job.budgetMaxPaisa / 100),
          materialsResponsibility: job.materialsResponsibility,
          toolsResponsibility: job.toolsResponsibility,
        }}
      />
    </main>
  );
}
