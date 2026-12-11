import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function formatDate(value: Date) {
  return new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Karachi' }).format(value);
}

export default async function AdminActivityPage() {
  const session = await getSession();
  if (!session) redirect('/login?next=/admin/activity');
  if (session.role !== 'SUPER_ADMIN') redirect('/admin');

  const entries = await prisma.auditLog.findMany({
    select: {
      id: true,
      action: true,
      entityType: true,
      entityId: true,
      metadata: true,
      createdAt: true,
      actor: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return (
    <main className="container admin-page">
      <div className="admin-page-heading">
        <div><div className="eyebrow">Administration</div><h1>Audit log</h1><p className="muted">Most recent 100 recorded account, verification, and document-access events.</p></div>
      </div>
      {entries.length ? (
        <div className="admin-audit-list">
          {entries.map(entry => (
            <article className="panel admin-audit-row" key={entry.id}>
              <div><strong>{entry.action.replaceAll('_', ' ')}</strong><span>{entry.entityType}{entry.entityId ? ` · ${entry.entityId}` : ''}</span></div>
              <div><strong>{entry.actor?.name || 'System'}</strong><span>{entry.actor?.email || 'No actor recorded'}</span></div>
              <time dateTime={entry.createdAt.toISOString()}>{formatDate(entry.createdAt)}</time>
              {entry.metadata && <pre>{JSON.stringify(entry.metadata, null, 2)}</pre>}
            </article>
          ))}
        </div>
      ) : <div className="panel admin-empty-state">No administrative activity has been recorded yet.</div>}
    </main>
  );
}
