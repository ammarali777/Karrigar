'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function AdminCategoryActions({
  id,
  active,
  priority,
}: {
  id: string;
  active: boolean;
  priority: number;
}) {
  const router = useRouter();
  const [nextActive, setNextActive] = useState(active);
  const [nextPriority, setNextPriority] = useState(String(priority));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    if (active && !nextActive && !window.confirm('Pause this category? Existing jobs and provider profiles will remain unchanged.')) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: nextActive, priority: Number(nextPriority) }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string'
          ? result.error
          : 'Category settings could not be saved.');
        return;
      }
      router.refresh();
    } catch {
      setError('The category update could not reach the server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-category-actions">
      <label className="admin-category-active">
        <input type="checkbox" checked={nextActive} onChange={event => setNextActive(event.target.checked)} />
        Active in marketplace
      </label>
      <label className="label" htmlFor={`category-priority-${id}`}>Discovery priority
        <select className="field" id={`category-priority-${id}`} value={nextPriority} onChange={event => setNextPriority(event.target.value)}>
          <option value="1">1 · Highest</option>
          <option value="2">2 · Standard</option>
          <option value="3">3 · Lower</option>
        </select>
      </label>
      <button className="btn btn-outline" type="button" disabled={busy} onClick={() => void save()}>{busy ? 'Saving…' : 'Save category'}</button>
      {error && <span className="admin-action-error" role="alert">{error}</span>}
    </div>
  );
}
