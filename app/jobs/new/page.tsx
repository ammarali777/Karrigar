import { redirect } from 'next/navigation';
import { JobForm } from '@/components/job-form';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function NewJobPage() {
  const user = await getSession();
  if (!user) redirect('/login?next=/jobs/new');
  if (user.role !== 'CUSTOMER') redirect('/dashboard');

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
      <div className="eyebrow">Tell us what you need</div>
      <h1 style={{ fontSize: 'clamp(32px,5vw,44px)', letterSpacing: '-1.5px', color: 'var(--navy)', margin: '10px 0' }}>Post a job request</h1>
      <p className="muted" style={{ lineHeight: 1.7, maxWidth: 650 }}>Share enough detail for professionals to make useful offers. Your exact street address is not shown publicly in the job feed.</p>
      <JobForm categories={categories} />
    </main>
  );
}
