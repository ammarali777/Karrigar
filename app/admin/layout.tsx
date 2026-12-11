import { redirect } from 'next/navigation';
import { WorkspaceShell } from '@/components/workspace-shell';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getSession();
  if (!user) redirect('/login?next=/admin');
  if (user.role !== 'SUPER_ADMIN' && user.role !== 'ADMIN' && user.role !== 'SUPPORT') redirect('/dashboard');
  return <WorkspaceShell user={user} variant="ADMIN">{children}</WorkspaceShell>;
}
