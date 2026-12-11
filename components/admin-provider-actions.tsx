'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function AdminProviderActions({ userId }: { userId: string }) {
  const router = useRouter();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState('');

  async function decide(decision: 'VERIFIED' | 'REJECTED') {
    if (decision === 'REJECTED' && !reason.trim()) {
      setError('Enter a reason before rejecting verification.');
      return;
    }
    if (!window.confirm(`${decision === 'VERIFIED' ? 'Approve' : 'Reject'} this provider verification?`)) return;
    setBusy(true);
    setError('');
    setSaved('');
    try {
      const response = await fetch(`/api/admin/providers/${encodeURIComponent(userId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, reason }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string' ? result.error : 'The verification decision failed.');
        return;
      }
      setSaved(decision === 'VERIFIED' ? 'Provider approved.' : 'Provider rejected.');
      router.refresh();
    } catch {
      setError('The verification request could not reach the server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-provider-actions">
      <label className="label" htmlFor={`provider-reason-${userId}`}>Rejection reason (required to reject)</label>
      <textarea className="field" id={`provider-reason-${userId}`} rows={2} maxLength={1000} value={reason} onChange={event => setReason(event.target.value)} />
      <div>
        <button className="btn btn-primary" type="button" disabled={busy} onClick={() => void decide('VERIFIED')}>{busy ? 'Saving…' : 'Approve verification'}</button>
        <button className="btn btn-outline" type="button" disabled={busy} onClick={() => void decide('REJECTED')}>Reject application</button>
      </div>
      {error && <span className="admin-action-error" role="alert">{error}</span>}
      {saved && <span className="admin-action-success" role="status">{saved}</span>}
    </div>
  );
}
