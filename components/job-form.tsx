'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { launchCategories } from '@/lib/categories';

export function JobForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [values, setValues] = useState({
    categorySlug: 'plumbing',
    title: '',
    description: '',
    city: 'Islamabad',
    area: '',
    urgency: 'FLEXIBLE',
    jobType: 'SINGLE_PROVIDER',
    workerCount: '1',
    budgetMinPkr: '',
    budgetMaxPkr: '',
    materialsResponsibility: 'TO_AGREE',
    toolsResponsibility: 'TO_AGREE',
  });
  const update = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setValues(current => ({ ...current, [event.target.name]: event.target.value }));

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to publish this job.');
      router.push(`/jobs/${result.job.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to publish this job.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="panel" style={{ display: 'grid', gap: 19, marginTop: 26 }}>
      <div>
        <label className="label" htmlFor="categorySlug">Service category *</label>
        <select className="field" id="categorySlug" name="categorySlug" value={values.categorySlug} onChange={update}>
          {launchCategories.filter(category => category.priority < 3).map(category =>
            <option value={category.slug} key={category.slug}>{category.name}</option>,
          )}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="title">Job title *</label>
        <input className="field" id="title" name="title" value={values.title} onChange={update} minLength={5} maxLength={120} placeholder="e.g. Repair leaking kitchen sink" required />
      </div>
      <div>
        <label className="label" htmlFor="description">Describe the work *</label>
        <textarea className="field" id="description" name="description" value={values.description} onChange={update} minLength={15} maxLength={3000} rows={5} placeholder="What needs fixing or building? Mention the size, condition, and any details that help providers quote accurately." required />
        <small className="muted">Do not include passwords or sensitive personal information.</small>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 16 }}>
        <div>
          <label className="label" htmlFor="city">City *</label>
          <select className="field" id="city" name="city" value={values.city} onChange={update}><option>Islamabad</option><option>Rawalpindi</option></select>
        </div>
        <div>
          <label className="label" htmlFor="area">Area / sector *</label>
          <input className="field" id="area" name="area" value={values.area} onChange={update} maxLength={100} placeholder="e.g. G-11, Bahria Phase 4" required />
        </div>
        <div>
          <label className="label" htmlFor="urgency">Timing *</label>
          <select className="field" id="urgency" name="urgency" value={values.urgency} onChange={update}>
            <option value="FLEXIBLE">Flexible</option><option value="SCHEDULED">Schedule in advance</option><option value="URGENT">Urgent</option>
          </select>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 16 }}>
        <div>
          <label className="label" htmlFor="jobType">Job type</label>
          <select className="field" id="jobType" name="jobType" value={values.jobType} onChange={event => setValues(current => ({ ...current, jobType: event.target.value, workerCount: event.target.value === 'SINGLE_PROVIDER' ? '1' : current.workerCount }))}>
            <option value="SINGLE_PROVIDER">One professional</option><option value="MULTI_WORKER">Multiple workers / team</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="workerCount">Number of workers</label>
          <input className="field" id="workerCount" name="workerCount" type="number" min="1" max="100" value={values.workerCount} onChange={update} required />
        </div>
      </div>
      <div>
        <div className="label">Optional budget (PKR)</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 12 }}>
          <input className="field" aria-label="Minimum budget in PKR" name="budgetMinPkr" type="number" min="0" value={values.budgetMinPkr} onChange={update} placeholder="Minimum" />
          <input className="field" aria-label="Maximum budget in PKR" name="budgetMaxPkr" type="number" min="0" value={values.budgetMaxPkr} onChange={update} placeholder="Maximum" />
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16 }}>
        <div>
          <label className="label" htmlFor="materialsResponsibility">Materials supplied by</label>
          <select className="field" id="materialsResponsibility" name="materialsResponsibility" value={values.materialsResponsibility} onChange={update}>
            <option value="TO_AGREE">To be agreed</option><option value="CUSTOMER">Customer</option><option value="PROVIDER">Provider</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="toolsResponsibility">Tools supplied by</label>
          <select className="field" id="toolsResponsibility" name="toolsResponsibility" value={values.toolsResponsibility} onChange={update}>
            <option value="TO_AGREE">To be agreed</option><option value="CUSTOMER">Customer</option><option value="PROVIDER">Provider</option>
          </select>
        </div>
      </div>
      {error && <div role="alert" style={{ background: '#FEF3F2', color: '#B42318', padding: 12, borderRadius: 10 }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 18, flexWrap: 'wrap', borderTop: '1px solid var(--line)', paddingTop: 18 }}>
        <span className="muted" style={{ fontSize: 12, maxWidth: 400 }}>Publishing a request does not guarantee an offer. Agree the full scope and price before work begins.</span>
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Publishing…' : 'Publish job request'}</button>
      </div>
    </form>
  );
}
