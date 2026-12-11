'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function AdminCaseActions({ caseId }: { caseId: string }) {
  const router = useRouter();
  const [resolution, setResolution] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function resolve() {
    if (!window.confirm('Mark this support case resolved?')) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/cases/${encodeURIComponent(caseId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolution }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string'
          ? result.error
          : 'Unable to resolve this case.');
        return;
      }
      router.refresh();
    } catch {
      setError('The resolution request could not reach the server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-case-actions">
      <label className="label" htmlFor={`case-resolution-${caseId}`}>Resolution notes
        <textarea className="field" id={`case-resolution-${caseId}`} rows={3} maxLength={2000} value={resolution} onChange={event => setResolution(event.target.value)} />
      </label>
      <button className="btn btn-outline" type="button" disabled={busy || resolution.trim().length < 5} onClick={() => void resolve()}>{busy ? 'Saving…' : 'Resolve case'}</button>
      {error && <span className="admin-action-error" role="alert">{error}</span>}
    </div>
  );
}
