'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function AdminPlatformSettings({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [nextEnabled, setNextEnabled] = useState(enabled);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function save() {
    if (enabled && !nextEnabled && !window.confirm('Pause all new account registrations? Existing users will remain unaffected.')) return;
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registrationEnabled: nextEnabled }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string'
          ? result.error
          : 'Platform settings could not be saved.');
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError('The settings update could not reach the server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-setting-control">
      <label className="admin-category-active">
        <input type="checkbox" checked={nextEnabled} onChange={event => setNextEnabled(event.target.checked)} />
        Allow public registration
      </label>
      <button className="btn btn-primary" type="button" disabled={busy || nextEnabled === enabled} onClick={() => void save()}>{busy ? 'Saving…' : 'Save setting'}</button>
      {error && <span className="admin-action-error" role="alert">{error}</span>}
      {saved && <span className="admin-action-success" role="status">Setting saved.</span>}
    </div>
  );
}
