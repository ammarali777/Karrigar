import { redirect } from 'next/navigation';
import { AdminPlatformSettings } from '@/components/admin-platform-settings';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const session = await getSession();
  if (!session) redirect('/login?next=/admin/settings');
  if (session.role !== 'SUPER_ADMIN') redirect('/admin');

  const registrationSetting = await prisma.platformConfiguration.findUnique({
    where: { key: 'newRegistrationsEnabled' },
    select: { value: true, updatedAt: true },
  });
  const enabled = typeof registrationSetting?.value === 'boolean' ? registrationSetting.value : true;

  return (
    <main className="container admin-page">
      <div className="admin-page-heading">
        <div><div className="eyebrow">Platform controls</div><h1>Settings</h1><p className="muted">Operational settings take effect immediately and are recorded in the audit log.</p></div>
      </div>
      <section className="panel admin-settings-card">
        <div>
          <h2>Public account registration</h2>
          <p className="muted">When disabled, new customer and provider registrations are rejected. Existing accounts can still sign in and use their assigned workspaces.</p>
          <span className={`admin-status-badge ${enabled ? 'admin-status-active' : 'admin-status-suspended'}`}>{enabled ? 'Open' : 'Paused'}</span>
          {registrationSetting && <small className="muted">Updated {registrationSetting.updatedAt.toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })}</small>}
        </div>
        <AdminPlatformSettings enabled={enabled} />
      </section>
      <p className="muted admin-settings-note">Payment controls are not shown because no payment processor is connected to this application.</p>
    </main>
  );
}
