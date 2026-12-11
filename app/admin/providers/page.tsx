import Link from 'next/link';
import { redirect } from 'next/navigation';
import { VerificationStatus } from '@prisma/client';
import { AdminProviderActions } from '@/components/admin-provider-actions';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<{ search?: string; status?: string }>;

function formatDate(value: Date) {
  return new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium', timeZone: 'Asia/Karachi' }).format(value);
}

export default async function AdminProvidersPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await getSession();
  if (!session) redirect('/login?next=/admin/providers');
  if (session.role !== 'SUPER_ADMIN') redirect('/admin');

  const params = await searchParams;
  const search = params.search?.trim().slice(0, 100) || '';
  const status = Object.values(VerificationStatus).find(value => value === params.status);
  const providers = await prisma.providerProfile.findMany({
    where: {
      ...(status ? { verificationStatus: status } : {}),
      ...(search ? { user: { is: { OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ] } } } : {}),
    },
    select: {
      id: true,
      userId: true,
      professionalTitle: true,
      city: true,
      area: true,
      verificationStatus: true,
      verificationReason: true,
      createdAt: true,
      skills: { select: { category: { select: { name: true } } } },
      user: {
        select: {
          name: true,
          email: true,
          status: true,
          privateAssets: {
            where: { purpose: 'QUALIFICATION_DOCUMENT' },
            select: { id: true, contentType: true, createdAt: true },
            orderBy: { createdAt: 'desc' },
          },
        },
      },
    },
    orderBy: [{ verificationStatus: 'asc' }, { createdAt: 'desc' }],
    take: 100,
  });

  return (
    <main className="container admin-page">
      <div className="admin-page-heading">
        <div><div className="eyebrow">Provider management</div><h1>Provider verification</h1><p className="muted">Review profiles submitted for verification. Decisions and document access are logged.</p></div>
      </div>
      <form className="admin-filter-form admin-provider-filter" method="get">
        <label className="label" htmlFor="admin-provider-search">Search providers
          <input className="field" id="admin-provider-search" name="search" defaultValue={search} placeholder="Name or email" />
        </label>
        <label className="label" htmlFor="admin-verification-filter">Verification status
          <select className="field" id="admin-verification-filter" name="status" defaultValue={status || ''}>
            <option value="">All statuses</option>
            {Object.values(VerificationStatus).map(value => <option value={value} key={value}>{value.replaceAll('_', ' ')}</option>)}
          </select>
        </label>
        <button className="btn btn-primary" type="submit">Apply filters</button>
      </form>
      {providers.length ? (
        <div className="admin-provider-list">
          {providers.map(provider => (
            <article className="panel admin-provider-card" key={provider.id}>
              <div className="admin-provider-summary">
                <div>
                  <h2>{provider.user.name}</h2>
                  <a href={`mailto:${provider.user.email}`}>{provider.user.email}</a>
                  <span>{provider.professionalTitle || 'Professional title not supplied'}</span>
                  <span>{provider.area || 'Area not supplied'}{provider.city ? `, ${provider.city}` : ''} · Joined {formatDate(provider.createdAt)}</span>
                </div>
                <span className={`admin-status-badge admin-status-${provider.verificationStatus.toLowerCase()}`}>{provider.verificationStatus.replaceAll('_', ' ')}</span>
                <div className="admin-user-roles">{provider.skills.map(skill => <span className="badge" key={skill.category.name}>{skill.category.name}</span>)}</div>
                {provider.verificationReason && <p className="muted">Previous decision: {provider.verificationReason}</p>}
                <div className="admin-provider-documents">
                  <strong>Private qualification documents</strong>
                  {provider.user.privateAssets.length
                    ? provider.user.privateAssets.map(asset => <Link href={`/api/profile-assets/${asset.id}`} key={asset.id} target="_blank" rel="noreferrer">{asset.contentType} · {formatDate(asset.createdAt)}</Link>)
                    : <span className="muted">No qualification documents submitted.</span>}
                </div>
              </div>
              {provider.verificationStatus === 'PENDING'
                ? <AdminProviderActions userId={provider.userId} />
                : <p className="muted admin-provider-status-note">Only pending submissions can be approved or rejected.</p>}
            </article>
          ))}
        </div>
      ) : <div className="panel admin-empty-state">No provider profiles match these filters.</div>}
    </main>
  );
}
