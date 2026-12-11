'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AccountStatus, UserRole } from '@prisma/client';

const manageableRoles: UserRole[] = ['CUSTOMER', 'PROVIDER', 'ADMIN', 'SUPPORT'];

export function AdminUserActions({
  userId,
  status,
  roles,
  protectedAccount,
}: {
  userId: string;
  status: AccountStatus;
  roles: UserRole[];
  protectedAccount: boolean;
}) {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>('CUSTOMER');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function update(payload: { action: 'status'; status: 'ACTIVE' | 'SUSPENDED' } | { action: 'role'; role: UserRole; enabled: boolean }) {
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(userId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string' ? result.error : 'The account update failed.');
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError('The account update could not reach the server.');
    } finally {
      setBusy(false);
    }
  }

  if (protectedAccount) return <span className="admin-protected-account">Protected Super Admin</span>;

  const nextStatus = status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
  return (
    <div className="admin-user-actions">
      <button
        className="btn btn-outline"
        type="button"
        disabled={busy}
        onClick={() => {
          if (window.confirm(`${nextStatus === 'SUSPENDED' ? 'Suspend' : 'Reactivate'} this account?`)) {
            void update({ action: 'status', status: nextStatus });
          }
        }}
      >
        {nextStatus === 'SUSPENDED' ? 'Suspend' : 'Reactivate'}
      </button>
      <div className="admin-role-action">
        <select aria-label="Select account role" value={role} disabled={busy} onChange={event => {
          const nextRole = manageableRoles.find(item => item === event.target.value);
          if (nextRole) setRole(nextRole);
        }}>
          {manageableRoles.map(item => <option value={item} key={item}>{item.replaceAll('_', ' ')}</option>)}
        </select>
        <button className="btn btn-outline" type="button" disabled={busy} onClick={() => {
          const enabled = !roles.includes(role);
          if (window.confirm(`${enabled ? 'Grant' : 'Revoke'} the ${role} role?`)) {
            void update({ action: 'role', role, enabled });
          }
        }}>
          {roles.includes(role) ? 'Revoke role' : 'Grant role'}
        </button>
      </div>
      {error && <span className="admin-action-error" role="alert">{error}</span>}
      {saved && <span className="admin-action-success" role="status">Saved</span>}
    </div>
  );
}
