import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AccountStatus, UserRole } from '@prisma/client';
import { AdminUserActions } from '@/components/admin-user-actions';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<{ search?: string; role?: string; status?: string; page?: string }>;

function formatDate(value: Date) {
  return new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium', timeZone: 'Asia/Karachi' }).format(value);
}

export default async function AdminUsersPage({ searchParams }: { searchParams: SearchParams }) {
  const session = await getSession();
  if (!session) redirect('/login?next=/admin/users');
  if (session.role !== 'SUPER_ADMIN') redirect('/admin');

  const params = await searchParams;
  const search = params.search?.trim().slice(0, 100) || '';
  const role = Object.values(UserRole).find(value => value === params.role);
  const status = Object.values(AccountStatus).find(value => value === params.status);
  const parsedPage = Number(params.page);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const pageSize = 30;
  const where = {
    ...(search ? {
      OR: [
        { name: { contains: search, mode: 'insensitive' as const } },
        { email: { contains: search, mode: 'insensitive' as const } },
        { phone: { contains: search, mode: 'insensitive' as const } },
      ],
    } : {}),
    ...(role ? { roleAssignments: { some: { role } } } : {}),
    ...(status ? { status } : {}),
  };
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
        roleAssignments: { select: { role: true } },
        providerProfile: { select: { id: true } },
        customerProfile: { select: { id: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.user.count({ where }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <main className="container admin-page">
      <div className="admin-page-heading">
        <div><div className="eyebrow">User management</div><h1>All users</h1><p className="muted">{total.toLocaleString('en-PK')} matching accounts</p></div>
      </div>
      <form className="admin-filter-form" method="get">
        <label className="label" htmlFor="admin-user-search">Search users
          <input className="field" id="admin-user-search" name="search" defaultValue={search} placeholder="Name, email or phone" />
        </label>
        <label className="label" htmlFor="admin-role-filter">Account role
          <select className="field" id="admin-role-filter" name="role" defaultValue={role || ''}>
            <option value="">All roles</option>
            {Object.values(UserRole).map(value => <option value={value} key={value}>{value.replaceAll('_', ' ')}</option>)}
          </select>
        </label>
        <label className="label" htmlFor="admin-status-filter">Account status
          <select className="field" id="admin-status-filter" name="status" defaultValue={status || ''}>
            <option value="">All statuses</option>
            {Object.values(AccountStatus).map(value => <option value={value} key={value}>{value.replaceAll('_', ' ')}</option>)}
          </select>
        </label>
        <button className="btn btn-primary" type="submit">Apply filters</button>
      </form>

      {users.length ? (
        <div className="admin-user-list">
          {users.map(user => {
            const roles = user.roleAssignments.map(assignment => assignment.role);
            return (
              <article className="panel admin-user-card" key={user.id}>
                <div className="admin-user-summary">
                  <div><h2>{user.name}</h2><a href={`mailto:${user.email}`}>{user.email}</a>{user.phone && <span>{user.phone}</span>}</div>
                  <div><span className={`admin-status-badge admin-status-${user.status.toLowerCase()}`}>{user.status.replaceAll('_', ' ')}</span><small>Joined {formatDate(user.createdAt)}</small></div>
                  <div className="admin-user-roles">{roles.map(item => <span className="badge" key={item}>{item.replaceAll('_', ' ')}</span>)}</div>
                  <div className="admin-user-profile-state">
                    <span>Customer profile: {user.customerProfile ? 'Present' : 'Not set up'}</span>
                    <span>Provider profile: {user.providerProfile ? 'Present' : 'Not set up'}</span>
                  </div>
                </div>
                <AdminUserActions userId={user.id} status={user.status} roles={roles} protectedAccount={roles.includes('SUPER_ADMIN')} />
              </article>
            );
          })}
        </div>
      ) : <div className="panel admin-empty-state">No users match these filters.</div>}

      <nav className="admin-pagination" aria-label="User list pages">
        <span>Page {page} of {pageCount}</span>
        {page > 1 && <Link className="btn btn-outline" href={{ pathname: '/admin/users', query: { search, role, status, page: page - 1 } }}>Previous</Link>}
        {page < pageCount && <Link className="btn btn-outline" href={{ pathname: '/admin/users', query: { search, role, status, page: page + 1 } }}>Next</Link>}
      </nav>
    </main>
  );
}
