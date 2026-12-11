import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BriefcaseBusiness, ClipboardList, ShieldCheck, Users } from 'lucide-react';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function formatDate(value: Date) {
  return new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Karachi' }).format(value);
}

export default async function AdminDashboardPage() {
  const user = await getSession();
  if (!user) redirect('/login?next=/admin');
  if (user.role !== 'SUPER_ADMIN') {
    return (
      <main className="container admin-page">
        <section className="panel admin-access-notice">
          <div className="eyebrow">Administrative access</div>
          <h1>This account is not the platform owner</h1>
          <p className="muted">Standard administrators and support accounts do not inherit Super Admin permissions. Switch to one of your assigned customer or provider workspaces, or sign out.</p>
        </section>
      </main>
    );
  }

  const [
    totalUsers,
    customers,
    providers,
    pendingVerifications,
    activeJobs,
    completedJobs,
    totalBookings,
    activeDisputes,
    activeCategories,
    openCases,
    recentUsers,
    recentActivity,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.userRoleAssignment.count({ where: { role: 'CUSTOMER' } }),
    prisma.userRoleAssignment.count({ where: { role: 'PROVIDER' } }),
    prisma.providerProfile.count({ where: { verificationStatus: 'PENDING' } }),
    prisma.jobRequest.count({ where: { status: { in: ['PUBLISHED', 'RECEIVING_OFFERS'] } } }),
    prisma.jobRequest.count({ where: { status: 'COMPLETED' } }),
    prisma.booking.count(),
    prisma.jobRequest.count({ where: { status: 'DISPUTED' } }),
    prisma.category.count({ where: { active: true } }),
    prisma.supportCase.count({ where: { status: { not: 'RESOLVED' } } }),
    prisma.user.findMany({
      select: { id: true, name: true, email: true, status: true, createdAt: true, roleAssignments: { select: { role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    prisma.auditLog.findMany({
      select: { id: true, action: true, entityType: true, createdAt: true, actor: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
  ]);
  const stats = [
    { label: 'Registered users', value: totalUsers, icon: Users },
    { label: 'Customer accounts', value: customers, icon: Users },
    { label: 'Provider accounts', value: providers, icon: BriefcaseBusiness },
    { label: 'Pending verifications', value: pendingVerifications, icon: ShieldCheck },
    { label: 'Active jobs', value: activeJobs, icon: ClipboardList },
    { label: 'Completed jobs', value: completedJobs, icon: ClipboardList },
    { label: 'Bookings', value: totalBookings, icon: BriefcaseBusiness },
    { label: 'Disputed jobs', value: activeDisputes, icon: ShieldCheck },
    { label: 'Active categories', value: activeCategories, icon: BriefcaseBusiness },
    { label: 'Open support cases', value: openCases, icon: ClipboardList },
  ];

  return (
    <main className="container admin-page">
      <div className="admin-page-heading">
        <div>
          <div className="eyebrow">Super Admin</div>
          <h1>Platform overview</h1>
          <p className="muted">Live counts from the KAARIGAR marketplace database.</p>
        </div>
        <span className="admin-role-badge">SUPER ADMIN</span>
      </div>
      <section className="admin-stat-grid" aria-label="Platform statistics">
        {stats.map(({ label, value, icon: Icon }) => (
          <article className="admin-stat-card" key={label}>
            <Icon size={20} aria-hidden />
            <span>{label}</span>
            <strong>{value.toLocaleString('en-PK')}</strong>
          </article>
        ))}
      </section>
      <div className="admin-overview-grid">
        <section className="panel admin-data-panel">
          <div className="admin-panel-heading"><h2>Recent registrations</h2><Link href="/admin/users">All users</Link></div>
          {recentUsers.length ? (
            <div className="admin-compact-list">
              {recentUsers.map(registeredUser => (
                <article className="admin-compact-row" key={registeredUser.id}>
                  <div><strong>{registeredUser.name}</strong><span>{registeredUser.email}</span></div>
                  <div><span>{registeredUser.roleAssignments.map(assignment => assignment.role).join(', ') || 'No roles'}</span><small>{formatDate(registeredUser.createdAt)}</small></div>
                </article>
              ))}
            </div>
          ) : <p className="muted">No accounts have been registered yet.</p>}
        </section>
        <section className="panel admin-data-panel">
          <div className="admin-panel-heading"><h2>Recent platform activity</h2><Link href="/admin/activity">Activity log</Link></div>
          {recentActivity.length ? (
            <div className="admin-compact-list">
              {recentActivity.map(activity => (
                <article className="admin-compact-row" key={activity.id}>
                  <div><strong>{activity.action.replaceAll('_', ' ')}</strong><span>{activity.entityType}{activity.actor ? ` · ${activity.actor.name}` : ''}</span></div>
                  <small>{formatDate(activity.createdAt)}</small>
                </article>
              ))}
            </div>
          ) : <p className="muted">No administrative activity has been recorded yet.</p>}
        </section>
      </div>
      <nav className="admin-quick-links" aria-label="Platform management">
        <Link className="btn btn-outline" href="/admin/marketplace">Jobs, bookings &amp; quotations</Link>
        <Link className="btn btn-outline" href="/admin/categories">Service categories</Link>
        <Link className="btn btn-outline" href="/admin/reports">Reports &amp; disputes</Link>
        <Link className="btn btn-outline" href="/admin/settings">Platform settings</Link>
      </nav>
    </main>
  );
}
