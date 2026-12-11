import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function formatDate(value: Date) {
  return new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium', timeZone: 'Asia/Karachi' }).format(value);
}

function formatMoney(value: number) {
  return new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(value / 100);
}

export default async function AdminMarketplacePage() {
  const session = await getSession();
  if (!session) redirect('/login?next=/admin/marketplace');
  if (session.role !== 'SUPER_ADMIN') redirect('/admin');

  const [jobs, bookings, offers] = await Promise.all([
    prisma.jobRequest.findMany({
      select: {
        id: true,
        title: true,
        city: true,
        area: true,
        status: true,
        createdAt: true,
        customer: { select: { name: true, email: true } },
        category: { select: { name: true } },
        _count: { select: { offers: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.booking.findMany({
      select: {
        id: true,
        status: true,
        paymentStatus: true,
        agreedTotalPaisa: true,
        createdAt: true,
        job: { select: { title: true } },
        customer: { select: { name: true } },
        provider: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.offer.findMany({
      select: {
        id: true,
        status: true,
        currentRevision: true,
        createdAt: true,
        job: { select: { title: true } },
        provider: { select: { name: true, email: true } },
        revisions: { select: { revision: true, totalPaisa: true }, orderBy: { revision: 'desc' }, take: 1 },
      },
      orderBy: { updatedAt: 'desc' },
      take: 30,
    }),
  ]);

  return (
    <main className="container admin-page">
      <div className="admin-page-heading">
        <div><div className="eyebrow">Marketplace operations</div><h1>Jobs, bookings &amp; quotations</h1><p className="muted">Recent activity from marketplace records; private job addresses are not displayed.</p></div>
      </div>
      <section className="admin-marketplace-section">
        <h2>Recent job posts</h2>
        <div className="admin-marketplace-grid">
          {jobs.map(job => (
            <article className="panel admin-marketplace-card" key={job.id}>
              <div><strong>{job.title}</strong><span>{job.category.name} · {job.area}, {job.city}</span></div>
              <div><span className="admin-status-badge">{job.status.replaceAll('_', ' ')}</span><small>{job._count.offers} quotations · {formatDate(job.createdAt)}</small></div>
              <span>Customer: {job.customer.name} · {job.customer.email}</span>
            </article>
          ))}
          {!jobs.length && <div className="panel admin-empty-state">No job posts yet.</div>}
        </div>
      </section>
      <section className="admin-marketplace-section">
        <h2>Recent bookings</h2>
        <div className="admin-marketplace-grid">
          {bookings.map(booking => (
            <article className="panel admin-marketplace-card" key={booking.id}>
              <div><strong>{booking.job.title}</strong><span>{formatMoney(booking.agreedTotalPaisa)} · {formatDate(booking.createdAt)}</span></div>
              <div><span className="admin-status-badge">{booking.status.replaceAll('_', ' ')}</span><small>Payment record: {booking.paymentStatus.replaceAll('_', ' ')}</small></div>
              <span>{booking.customer.name} ↔ {booking.provider.name}</span>
            </article>
          ))}
          {!bookings.length && <div className="panel admin-empty-state">No bookings yet.</div>}
        </div>
      </section>
      <section className="admin-marketplace-section">
        <h2>Recent quotations</h2>
        <div className="admin-marketplace-grid">
          {offers.map(offer => (
            <article className="panel admin-marketplace-card" key={offer.id}>
              <div><strong>{offer.job.title}</strong><span>{offer.provider.name} · {offer.provider.email}</span></div>
              <div><span className="admin-status-badge">{offer.status.replaceAll('_', ' ')}</span><small>Revision {offer.currentRevision} · {offer.revisions[0] ? formatMoney(offer.revisions[0].totalPaisa) : 'No quote value'}</small></div>
            </article>
          ))}
          {!offers.length && <div className="panel admin-empty-state">No quotations yet.</div>}
        </div>
      </section>
      <p className="muted admin-settings-note">Payment statuses shown here are marketplace records only; no payment gateway or financial operations are connected.</p>
    </main>
  );
}
