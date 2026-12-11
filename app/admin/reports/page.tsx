import { redirect } from 'next/navigation';
import { AdminCaseActions } from '@/components/admin-case-actions';
import { AdminDisputeActions } from '@/components/admin-dispute-actions';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function formatDate(value: Date) {
  return new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium', timeZone: 'Asia/Karachi' }).format(value);
}

export default async function AdminReportsPage() {
  const session = await getSession();
  if (!session) redirect('/login?next=/admin/reports');
  if (session.role !== 'SUPER_ADMIN') redirect('/admin');

  const [cases, disputes] = await Promise.all([
    prisma.supportCase.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }),
    prisma.jobRequest.findMany({
      where: { status: 'DISPUTED' },
      select: {
        id: true,
        title: true,
        createdAt: true,
        customer: { select: { name: true, email: true } },
        booking: { select: { id: true, status: true, provider: { select: { name: true, email: true } } } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    }),
  ]);

  return (
    <main className="container admin-page">
      <div className="admin-page-heading">
        <div><div className="eyebrow">Trust &amp; safety</div><h1>Reports &amp; disputes</h1><p className="muted">Review support cases and resolve disputed jobs. Every resolution is audited.</p></div>
      </div>
      <section className="admin-marketplace-section">
        <h2>Support cases <span className="admin-section-count">{cases.length}</span></h2>
        {cases.length ? (
          <div className="admin-case-list">
            {cases.map(item => (
              <article className="panel admin-case-card" key={item.id}>
                <div className="admin-case-summary">
                  <strong>{item.subject}</strong>
                  <span>{item.description}</span>
                  <small>Opened by {item.openedById}{item.bookingId ? ` · Booking ${item.bookingId}` : ''} · {formatDate(item.createdAt)}</small>
                  <span className="admin-status-badge">{item.status.replaceAll('_', ' ')}</span>
                  {item.resolution && <p className="muted">Resolution: {item.resolution}</p>}
                </div>
                {item.status !== 'RESOLVED' && <AdminCaseActions caseId={item.id} />}
              </article>
            ))}
          </div>
        ) : <div className="panel admin-empty-state">No support cases have been submitted.</div>}
      </section>
      <section className="admin-marketplace-section">
        <h2>Disputed jobs <span className="admin-section-count">{disputes.length}</span></h2>
        {disputes.length ? (
          <div className="admin-case-list">
            {disputes.map(job => (
              <article className="panel admin-case-card" key={job.id}>
                <div className="admin-case-summary">
                  <strong>{job.title}</strong>
                  <span>Customer: {job.customer.name} · {job.customer.email}</span>
                  <span>{job.booking ? `Provider: ${job.booking.provider.name} · ${job.booking.provider.email} · Booking ${job.booking.status}` : 'No booking associated'}</span>
                  <small>Job {job.id} · Updated {formatDate(job.createdAt)}</small>
                </div>
                <AdminDisputeActions jobId={job.id} />
              </article>
            ))}
          </div>
        ) : <div className="panel admin-empty-state">No disputed jobs.</div>}
      </section>
    </main>
  );
}
