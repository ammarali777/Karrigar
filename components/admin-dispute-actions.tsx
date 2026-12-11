'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function AdminDisputeActions({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [decision, setDecision] = useState<'CANCELLED' | 'COMPLETED'>('CANCELLED');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function resolve() {
    const outcome = decision === 'CANCELLED' ? 'cancel this job and booking' : 'mark this job and booking complete';
    if (!window.confirm(`Resolve the dispute and ${outcome}?`)) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/disputes/${encodeURIComponent(jobId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, reason }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string'
          ? result.error
          : 'Unable to resolve this dispute.');
        return;
      }
      router.refresh();
    } catch {
      setError('The dispute resolution request could not reach the server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-case-actions">
      <label className="label" htmlFor={`dispute-decision-${jobId}`}>Resolution outcome
        <select className="field" id={`dispute-decision-${jobId}`} value={decision} onChange={event => {
          const value = event.target.value;
          if (value === 'CANCELLED' || value === 'COMPLETED') setDecision(value);
        }}>
          <option value="CANCELLED">Cancel job / booking</option>
          <option value="COMPLETED">Mark job / booking complete</option>
        </select>
      </label>
      <label className="label" htmlFor={`dispute-reason-${jobId}`}>Decision notes
        <textarea className="field" id={`dispute-reason-${jobId}`} rows={3} maxLength={1000} value={reason} onChange={event => setReason(event.target.value)} />
      </label>
      <button className="btn btn-primary" type="button" disabled={busy || reason.trim().length < 5} onClick={() => void resolve()}>{busy ? 'Saving…' : 'Resolve dispute'}</button>
      {error && <span className="admin-action-error" role="alert">{error}</span>}
    </div>
  );
}
