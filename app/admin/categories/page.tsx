import { redirect } from 'next/navigation';
import { AdminCategoryActions } from '@/components/admin-category-actions';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage() {
  const session = await getSession();
  if (!session) redirect('/login?next=/admin/categories');
  if (session.role !== 'SUPER_ADMIN') redirect('/admin');

  const categories = await prisma.category.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      priority: true,
      active: true,
      _count: { select: { jobs: true, skills: true } },
    },
    orderBy: [{ priority: 'asc' }, { name: 'asc' }],
  });

  return (
    <main className="container admin-page">
      <div className="admin-page-heading">
        <div><div className="eyebrow">Marketplace configuration</div><h1>Service categories</h1><p className="muted">Activate or pause categories and adjust their discovery priority. Existing jobs and provider skills are preserved.</p></div>
      </div>
      <div className="admin-category-list">
        {categories.map(category => (
          <article className="panel admin-category-card" key={category.id}>
            <div className="admin-category-description">
              <div><h2>{category.name}</h2><code>{category.slug}</code></div>
              <p className="muted">{category.description || 'No description'}</p>
              <span>{category._count.jobs} jobs · {category._count.skills} provider profiles</span>
            </div>
            <AdminCategoryActions
              id={category.id}
              active={category.active}
              priority={category.priority}
            />
          </article>
        ))}
      </div>
    </main>
  );
}
