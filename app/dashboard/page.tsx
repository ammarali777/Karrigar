import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, BriefcaseBusiness, ClipboardList, ShieldCheck } from 'lucide-react';
import { Prisma } from '@prisma/client';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { WorkspaceShell } from '@/components/workspace-shell';
import { ProviderVerificationSubmit } from '@/components/provider-verification-submit';
import { BookingList } from '@/components/booking-list';
import { NotificationList } from '@/components/notification-list';

export const dynamic = 'force-dynamic';

function formatPaisa(value: number | null) {
  if (value === null) return 'Budget not shared';
  return new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(value / 100);
}

function formatBudget(min: number | null, max: number | null) {
  if (min === null && max === null) return 'Budget not shared';
  if (min === null) return `Up to ${formatPaisa(max)}`;
  if (max === null) return `From ${formatPaisa(min)}`;
  return `${formatPaisa(min)} – ${formatPaisa(max)}`;
}

function formatStatus(status: string) {
  return status.replaceAll('_', ' ').toLowerCase().replace(/^\w/, letter => letter.toUpperCase());
}

export default async function DashboardPage() {
  const user = await getSession();
  if (!user) redirect('/login?next=/dashboard');
  if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN' || user.role === 'SUPPORT') redirect('/admin');
  if (user.role !== 'CUSTOMER' && user.role !== 'PROVIDER') redirect('/login?next=/dashboard');

  if (user.role === 'PROVIDER') {
    const profile = await prisma.providerProfile.findUnique({
      where: { userId: user.id },
      include: { skills: { include: { category: { select: { name: true } } } } },
    });
    const categoryIds = profile?.skills.map(skill => skill.categoryId) ?? [];
    const canDiscoverJobs = profile?.available === true && profile.verificationStatus === 'VERIFIED';
    const jobFilter = {
      status: { in: ['PUBLISHED', 'RECEIVING_OFFERS'] },
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      category: { active: true },
      ...(canDiscoverJobs && categoryIds.length ? { categoryId: { in: categoryIds } } : { id: '__no_provider_skills__' }),
    } satisfies Prisma.JobRequestWhereInput;
    const [activeOffers, acceptedOffers, activeBookings, completedWork, matchingJobsCount, matchingJobs] = await Promise.all([
      prisma.offer.count({ where: { providerId: user.id, status: { in: ['ACTIVE', 'COUNTERED'] } } }),
      prisma.offer.count({ where: { providerId: user.id, status: 'ACCEPTED' } }),
      prisma.booking.count({ where: { providerId: user.id, status: { in: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETION_PENDING'] } } }),
      prisma.booking.count({ where: { providerId: user.id, status: 'COMPLETED' } }),
      prisma.jobRequest.count({ where: jobFilter }),
      prisma.jobRequest.findMany({
        where: jobFilter,
        select: {
          id: true,
          title: true,
          city: true,
          area: true,
          budgetMinPaisa: true,
          budgetMaxPaisa: true,
          category: { select: { name: true } },
          _count: { select: { offers: true } },
        },
        orderBy: { publishedAt: 'desc' },
        take: 3,
      }),
    ]);

    return (
      <WorkspaceShell user={user} variant="PROVIDER" profileCompletion={profile?.profileCompletion ?? 0} verificationStatus={profile?.verificationStatus}>
      <main className="container" style={{ padding: '48px 0 76px' }}>
        <div className="dashboard-welcome">
          <div>
            <div className="eyebrow">Your provider workspace</div>
            <h1>Welcome, {user.name.split(' ')[0]}.</h1>
            <p className="muted">Find suitable work, send clear offers and build your professional reputation.</p>
          </div>
          <div className="dashboard-actions">
            <Link href="/jobs" className="btn btn-primary">Browse jobs <ArrowRight size={16} /></Link>
            <Link href="/offers" className="btn btn-outline">Offers &amp; history</Link>
            <Link href="/messages" className="btn btn-outline">Messages</Link>
            <form action="/api/auth/logout" method="post"><button className="btn btn-outline" type="submit">Log out</button></form>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card"><ClipboardList color="var(--teal)" /><span>Available opportunities</span><strong>{matchingJobsCount}</strong></div>
          <div className="stat-card"><BriefcaseBusiness color="var(--teal)" /><span>Submitted offers</span><strong>{activeOffers}</strong></div>
          <div className="stat-card"><BriefcaseBusiness color="var(--teal)" /><span>Accepted offers</span><strong>{acceptedOffers}</strong></div>
          <div className="stat-card"><BriefcaseBusiness color="var(--teal)" /><span>Active bookings</span><strong>{activeBookings}</strong></div>
          <div className="stat-card"><ShieldCheck color="var(--teal)" /><span>Completed work</span><strong>{completedWork}</strong></div>
          <div className="stat-card"><ShieldCheck color="var(--teal)" /><span>Profile completion</span><strong>{profile?.profileCompletion ?? 0}%</strong></div>
        </div>

        <BookingList role="PROVIDER" />
        <NotificationList />

        <section className="panel provider-profile-status" id="provider-verification">
          <div className="provider-profile-heading"><div><div className="eyebrow">Your professional profile</div><h2>{profile?.professionalTitle || 'Profile details'}</h2></div><span className="badge">Verification: {formatStatus(profile?.verificationStatus ?? 'NOT_SUBMITTED')}</span></div>
          <div className="completion-track" role="progressbar" aria-label="Provider profile completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={profile?.profileCompletion ?? 0}><span style={{ width: `${profile?.profileCompletion ?? 0}%` }} /></div>
          <p className="muted" style={{ marginBottom: 0 }}>{profile?.skills.map(skill => skill.category.name).join(', ') || 'No service categories are listed yet.'}</p>
          {profile?.verificationStatus !== 'VERIFIED' && <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>Your account is active, but your profile has not been verified. Uploaded certificates are private and do not count as verification until reviewed.</p>}
          {profile && <ProviderVerificationSubmit status={profile.verificationStatus} />}
        </section>

        <div className="dashboard-section-heading"><div><div className="eyebrow">Recommended for your services</div><h2>Open jobs in your categories</h2></div><Link href="/jobs">View all <ArrowRight size={15} /></Link></div>
        {matchingJobs.length ? (
          <div className="dashboard-job-list">{matchingJobs.map(job => (
            <Link className="dashboard-job" href={`/jobs/${job.id}`} key={job.id}>
              <div><span className="badge">{job.category.name}</span><h3>{job.title}</h3><p className="muted">{job.area}, {job.city} · {formatBudget(job.budgetMinPaisa, job.budgetMaxPaisa)}</p></div>
              <div className="job-offer-count">{job._count.offers} {job._count.offers === 1 ? 'offer' : 'offers'} <ArrowRight size={14} /></div>
            </Link>
          ))}</div>
        ) : <div className="panel muted">{canDiscoverJobs ? 'There are no open jobs matching your selected categories right now.' : 'Complete provider verification and set your profile to available to discover jobs.'}</div>}

        <style>{`.dashboard-welcome{display:flex;justify-content:space-between;align-items:end;gap:20px;flex-wrap:wrap}.dashboard-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.dashboard-welcome h1{font-size:clamp(32px,5vw,46px);letter-spacing:-2px;color:var(--navy);margin:9px 0}.dashboard-welcome p{margin:0}.stats-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:32px 0}.stat-card{border:1px solid var(--line);border-radius:16px;padding:20px;background:#fff;display:grid;gap:10px}.stat-card span{font-size:13px;color:var(--slate)}.stat-card strong{font-size:30px;color:var(--navy)}.provider-profile-status{display:grid;gap:15px}.provider-profile-heading{display:flex;justify-content:space-between;align-items:center;gap:15px;flex-wrap:wrap}.provider-profile-heading h2{color:var(--navy);margin:7px 0 0}.completion-track{height:8px;border-radius:99px;background:var(--line);overflow:hidden}.completion-track span{display:block;height:100%;background:var(--maroon);border-radius:inherit}.dashboard-section-heading{display:flex;justify-content:space-between;align-items:end;gap:14px;margin:40px 0 16px}.dashboard-section-heading h2{color:var(--navy);margin:7px 0 0}.dashboard-section-heading>a{display:inline-flex;align-items:center;gap:5px;color:var(--teal);font-size:14px;font-weight:700}.dashboard-job-list{display:grid;gap:12px}.dashboard-job{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:20px;border:1px solid var(--line);border-radius:15px;background:#fff}.dashboard-job h3{color:var(--navy);margin:12px 0 5px;font-size:18px}.dashboard-job p{margin:0;font-size:13px}.job-offer-count{display:flex;align-items:center;gap:5px;color:var(--teal);font-size:13px;white-space:nowrap}@media(max-width:650px){.stats-grid{grid-template-columns:1fr}.dashboard-job{align-items:flex-start;flex-direction:column}.job-offer-count{white-space:normal}}`}</style>
      </main>
      </WorkspaceShell>
    );
  }

  const [customerProfile, jobs, draftJobs, openJobs, offersReceived, activeBookings, completedJobs, closedJobs, profilePicture] = await Promise.all([
    prisma.customerProfile.findUnique({ where: { userId: user.id } }),
    prisma.jobRequest.findMany({
      where: { customerId: user.id },
      select: {
        id: true,
        title: true,
        city: true,
        area: true,
        status: true,
        updatedAt: true,
        category: { select: { name: true } },
        _count: { select: { offers: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 10,
    }),
    prisma.jobRequest.count({ where: { customerId: user.id, status: 'DRAFT' } }),
    prisma.jobRequest.count({
      where: {
        customerId: user.id,
        status: { in: ['PUBLISHED', 'RECEIVING_OFFERS'] },
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    }),
    prisma.offer.count({ where: { job: { customerId: user.id } } }),
    prisma.booking.count({ where: { customerId: user.id, status: { in: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETION_PENDING'] } } }),
    prisma.booking.count({ where: { customerId: user.id, status: 'COMPLETED' } }),
    prisma.jobRequest.count({ where: { customerId: user.id, status: { in: ['CANCELLED', 'DISPUTED'] } } }),
    prisma.privateAsset.findFirst({ where: { userId: user.id, purpose: 'PROFILE_PICTURE' }, select: { id: true } }),
  ]);
  const customerProfileCompletion = customerProfile ? 100 : 0;

  return (
    <WorkspaceShell user={user} variant="CUSTOMER">
    <main className="container" style={{ padding: '48px 0 76px' }}>
      <div className="dashboard-welcome">
        <div><div className="eyebrow">Your customer workspace</div><h1>Welcome, {user.name.split(' ')[0]}.</h1><p className="muted">Manage your service requests and compare offers in one place.</p></div>
        <div className="dashboard-actions">
          <Link href="/jobs/new" className="btn btn-primary">Post a job <ArrowRight size={16} /></Link>
          <Link href="/offers" className="btn btn-outline">Offers &amp; history</Link>
          <Link href="/messages" className="btn btn-outline">Messages</Link>
          <form action="/api/auth/logout" method="post"><button className="btn btn-outline" type="submit">Log out</button></form>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><ClipboardList color="var(--teal)" /><span>Draft jobs</span><strong>{draftJobs}</strong></div>
        <div className="stat-card"><ClipboardList color="var(--teal)" /><span>Open jobs</span><strong>{openJobs}</strong></div>
        <div className="stat-card"><BriefcaseBusiness color="var(--teal)" /><span>Received offers</span><strong>{offersReceived}</strong></div>
        <div className="stat-card"><BriefcaseBusiness color="var(--teal)" /><span>Active bookings</span><strong>{activeBookings}</strong></div>
        <div className="stat-card"><ShieldCheck color="var(--teal)" /><span>Completed jobs</span><strong>{completedJobs}</strong></div>
        <div className="stat-card"><ShieldCheck color="var(--teal)" /><span>Cancelled / disputed</span><strong>{closedJobs}</strong></div>
        <div className="stat-card"><ShieldCheck color="var(--teal)" /><span>Profile completion</span><strong>{customerProfileCompletion}%</strong></div>
      </div>

      <BookingList role="CUSTOMER" />
      <NotificationList />

      <section className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div><div className="eyebrow">Your location</div><h2 style={{ color: 'var(--navy)', margin: '7px 0' }}>{customerProfile ? `${customerProfile.area}, ${customerProfile.city}` : 'Add your service location'}</h2><p className="muted" style={{ margin: 0 }}>{profilePicture ? 'Profile picture added' : 'You can add a profile picture to your account preferences.'}</p></div>
        <span className="badge">Customer account</span>
      </section>

      <div className="dashboard-section-heading"><div><div className="eyebrow">Manage your work</div><h2>Your recent requests</h2></div><Link href="/jobs/new" className="btn btn-outline">Post a request <ArrowRight size={15} /></Link></div>
      {jobs.length ? (
        <div className="dashboard-job-list">{jobs.map(job => (
          <Link className="dashboard-job" href={job.status === 'DRAFT' ? `/jobs/${job.id}/edit` : `/jobs/${job.id}`} key={job.id}>
            <div><span className="badge">{job.category.name}</span><h3>{job.title || 'Untitled draft'}</h3><p className="muted">{job.area || 'Location not set'}, {job.city} · {formatStatus(job.status)}</p></div>
            <div className="job-offer-count">{job._count.offers} {job._count.offers === 1 ? 'offer' : 'offers'} <ArrowRight size={14} /></div>
          </Link>
        ))}</div>
      ) : <div className="panel muted">You haven&apos;t posted a service request yet. When you do, it will appear here.</div>}

      <style>{`.dashboard-welcome{display:flex;justify-content:space-between;align-items:end;gap:20px;flex-wrap:wrap}.dashboard-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.dashboard-welcome h1{font-size:clamp(32px,5vw,46px);letter-spacing:-2px;color:var(--navy);margin:9px 0}.dashboard-welcome p{margin:0}.stats-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:32px 0}.stat-card{border:1px solid var(--line);border-radius:16px;padding:20px;background:#fff;display:grid;gap:10px}.stat-card span{font-size:13px;color:var(--slate)}.stat-card strong{font-size:30px;color:var(--navy)}.dashboard-section-heading{display:flex;justify-content:space-between;align-items:end;gap:14px;margin:40px 0 16px}.dashboard-section-heading h2{color:var(--navy);margin:7px 0 0}.dashboard-section-heading>a{display:inline-flex;align-items:center;gap:5px;color:var(--teal);font-size:14px;font-weight:700}.dashboard-job-list{display:grid;gap:12px}.dashboard-job{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:20px;border:1px solid var(--line);border-radius:15px;background:#fff}.dashboard-job h3{color:var(--navy);margin:12px 0 5px;font-size:18px}.dashboard-job p{margin:0;font-size:13px}.job-offer-count{display:flex;align-items:center;gap:5px;color:var(--teal);font-size:13px;white-space:nowrap}@media(max-width:650px){.stats-grid{grid-template-columns:1fr}.dashboard-job{align-items:flex-start;flex-direction:column}.job-offer-count{white-space:normal}}`}</style>
    </main>
      </WorkspaceShell>
  );
}
