'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function ProviderVerificationSubmit({ status }: { status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (status === 'PENDING' || status === 'VERIFIED') return null;

  async function submit() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/provider/verification/submit', { method: 'POST' });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string' ? result.error : 'Unable to submit for review.');
        return;
      }
      router.refresh();
    } catch {
      setError('The verification request could not reach the server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="provider-verification-submit">
      <button className="btn btn-outline" type="button" onClick={() => void submit()} disabled={busy}>{busy ? 'Submitting…' : 'Submit profile for verification'}</button>
      {error && <span className="workspace-switch-error" role="alert">{error}</span>}
    </div>
  );
}
