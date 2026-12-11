'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Send } from 'lucide-react';

type OfferFormValues = {
  totalPkr: string;
  laborPkr: string;
  materialsPkr: string;
  transportPkr: string;
  durationHours: string;
  scopeIncluded: string;
  scopeExcluded: string;
};

const initialValues: OfferFormValues = {
  totalPkr: '',
  laborPkr: '',
  materialsPkr: '0',
  transportPkr: '0',
  durationHours: '',
  scopeIncluded: '',
  scopeExcluded: '',
};

export function OfferForm({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const response = await fetch(`/api/jobs/${jobId}/offers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          durationHours: values.durationHours || undefined,
          scopeExcluded: values.scopeExcluded || undefined,
          workerCount: 1,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to send offer.');
      router.push(`/offers/${result.offerId}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to send offer.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="offer-form">
      <label className="label" htmlFor="offer-scope">Scope included *</label>
      <textarea className="field" id="offer-scope" value={values.scopeIncluded} onChange={event => setValues({ ...values, scopeIncluded: event.target.value })} minLength={5} maxLength={1500} rows={4} required placeholder="Describe the work included in your quote." />
      <label className="label" htmlFor="offer-excluded" style={{ marginTop: 10 }}>Scope excluded</label>
      <textarea className="field" id="offer-excluded" value={values.scopeExcluded} onChange={event => setValues({ ...values, scopeExcluded: event.target.value })} maxLength={1500} rows={2} placeholder="Optional exclusions." />
      <label className="label" htmlFor="offer-duration">Estimated duration (hours)<input className="field" id="offer-duration" value={values.durationHours} onChange={event => setValues({ ...values, durationHours: event.target.value })} type="number" min="1" max="8760" step="1" /></label>
      <div className="offer-price-grid">
        <label className="label" htmlFor="offer-total">Total (PKR) *<input className="field" id="offer-total" value={values.totalPkr} onChange={event => setValues({ ...values, totalPkr: event.target.value })} type="number" min="1" step="1" required /></label>
        <label className="label" htmlFor="offer-labor">Labor (PKR) *<input className="field" id="offer-labor" value={values.laborPkr} onChange={event => setValues({ ...values, laborPkr: event.target.value })} type="number" min="0" step="1" required /></label>
        <label className="label" htmlFor="offer-materials">Materials<input className="field" id="offer-materials" value={values.materialsPkr} onChange={event => setValues({ ...values, materialsPkr: event.target.value })} type="number" min="0" step="1" /></label>
        <label className="label" htmlFor="offer-transport">Transport<input className="field" id="offer-transport" value={values.transportPkr} onChange={event => setValues({ ...values, transportPkr: event.target.value })} type="number" min="0" step="1" /></label>
      </div>
      {error && <p role="alert" className="offer-form-error">{error}</p>}
      <button className="btn btn-teal" style={{ width: '100%', marginTop: 18 }} type="submit" disabled={submitting}>
        <Send size={17} /> {submitting ? 'Sending…' : 'Send offer'}
      </button>
      <style>{`
        .offer-form{display:grid;gap:8px}.offer-price-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}
        .offer-price-grid .label{display:grid;gap:7px}.offer-form-error{padding:10px;border-radius:7px;background:#fff2f3;color:#7a1d2b;font-size:13px}
        @media(max-width:420px){.offer-price-grid{grid-template-columns:1fr}}
      `}</style>
    </form>
  );
}
