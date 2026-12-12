'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock3, History, RefreshCw, Send } from 'lucide-react';

type Revision = {
  id: string;
  revision: number;
  totalPaisa: number;
  laborPaisa: number;
  materialsPaisa: number;
  transportPaisa: number;
  scopeIncluded: string;
  scopeExcluded: string | null;
  durationHours: number | null;
  workerCount: number;
  createdAt: string;
  createdBy: { name: string; role: string | null };
};

type OfferDetail = {
  id: string;
  status: string;
  currentRevision: number;
  expiresAt: string | null;
  job: { id: string; title: string; status: string; customerId: string; currency: string };
  provider: { id: string; name: string };
  revisions: Revision[];
  actions: { canCounter: boolean; canAccept: boolean; canWithdraw: boolean };
};

type CounterForm = {
  totalPkr: string;
  laborPkr: string;
  materialsPkr: string;
  transportPkr: string;
  scopeIncluded: string;
  scopeExcluded: string;
};

const initialForm: CounterForm = {
  totalPkr: '',
  laborPkr: '',
  materialsPkr: '0',
  transportPkr: '0',
  scopeIncluded: '',
  scopeExcluded: '',
};

function formatPrice(paisa: number, currency: string) {
  return new Intl.NumberFormat('en-PK', { style: 'currency', currency, maximumFractionDigits: 0 }).format(paisa / 100);
}

export default function OfferDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [offer, setOffer] = useState<OfferDetail | null>(null);
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadOffer = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/offers/${id}`, { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load this offer.');
      setOffer(result.offer);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load this offer.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { void loadOffer(); }, [loadOffer, refreshKey]);

  async function submitCounter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!offer) return;
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/offers/${offer.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          expectedRevision: offer.currentRevision,
          scopeExcluded: form.scopeExcluded || undefined,
          workerCount: 1,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) {
          setNotice('The offer changed while you were responding. The latest revision history has been refreshed.');
          setRefreshKey(key => key + 1);
        }
        throw new Error(result.error || 'Unable to submit counteroffer.');
      }
      setForm(initialForm);
      setNotice('Counteroffer saved. The other participant can now respond.');
      setRefreshKey(key => key + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to submit counteroffer.');
    } finally {
      setSaving(false);
    }
  }

  async function acceptOffer() {
    if (!offer) return;
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/offers/${offer.id}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expectedRevision: offer.currentRevision }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) {
          setNotice('The offer changed while you were accepting it. The latest revision history has been refreshed.');
          setRefreshKey(key => key + 1);
        }
        throw new Error(result.error || 'Unable to accept this offer.');
      }
      setNotice('Offer accepted. The booking is confirmed.');
      setRefreshKey(key => key + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to accept this offer.');
    } finally {
      setSaving(false);
    }
  }

  async function withdrawOffer() {
    if (!offer || !window.confirm('Withdraw this offer? You will not be able to submit another offer for this job.')) return;
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/offers/${offer.id}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to withdraw this offer.');
      setNotice('Offer withdrawn.');
      setRefreshKey(key => key + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to withdraw this offer.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="container" style={{ maxWidth: 920, padding: '42px 0 72px' }}>
      <Link href="/offers" className="back-link"><ArrowLeft size={16} /> All offers</Link>
      {loading && <p role="status" className="panel" style={{ marginTop: 24 }}>Loading offer and revision history…</p>}
      {error && <div role="alert" className="offer-alert">{error}</div>}
      {notice && <p role="status" className="offer-notice">{notice}</p>}
      {!loading && offer && (
        <>
          <header className="offer-heading">
            <div>
              <div className="eyebrow">Offer negotiation · {offer.status.replaceAll('_', ' ')}</div>
              <h1>{offer.job.title}</h1>
              <p className="muted">From {offer.provider.name} · {offer.revisions.length} {offer.revisions.length === 1 ? 'revision' : 'revisions'}</p>
            </div>
            <button type="button" className="btn btn-outline" onClick={() => setRefreshKey(key => key + 1)} disabled={saving}>
              <RefreshCw size={16} /> Refresh
            </button>
          </header>

          <section aria-labelledby="history-heading" className="panel" style={{ marginTop: 24 }}>
            <h2 id="history-heading" className="section-title"><History size={20} /> Complete revision history</h2>
            <ol className="revision-list">
              {offer.revisions.map(revision => (
                <li className="revision-card" key={revision.id}>
                  <div className="revision-top">
                    <strong>Revision {revision.revision}</strong>
                    <strong>{formatPrice(revision.totalPaisa, offer.job.currency)}</strong>
                  </div>
                  <p className="muted revision-meta">
                    {revision.createdBy.name} ({revision.createdBy.role?.toLowerCase() ?? 'participant'}) ·{' '}
                    {new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(revision.createdAt))}
                  </p>
                  <div className="price-breakdown">
                    <span>Labor <strong>{formatPrice(revision.laborPaisa, offer.job.currency)}</strong></span>
                    <span>Materials <strong>{formatPrice(revision.materialsPaisa, offer.job.currency)}</strong></span>
                    <span>Transport <strong>{formatPrice(revision.transportPaisa, offer.job.currency)}</strong></span>
                  </div>
                  <div className="revision-scope"><strong>Included</strong><p>{revision.scopeIncluded}</p></div>
                  {revision.scopeExcluded && <div className="revision-scope"><strong>Excluded</strong><p>{revision.scopeExcluded}</p></div>}
                  <p className="muted revision-meta">
                    {revision.durationHours ? `${revision.durationHours} hours` : 'Duration not specified'} · {revision.workerCount} {revision.workerCount === 1 ? 'worker' : 'workers'}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          {offer.actions.canAccept && (
            <section className="panel action-panel">
              <h2 className="section-title"><CheckCircle2 size={20} /> Accept the current terms</h2>
              <p className="muted">Accepting revision {offer.currentRevision} books the job at {formatPrice(offer.revisions[offer.revisions.length - 1].totalPaisa, offer.job.currency)}.</p>
              <button className="btn btn-primary" type="button" disabled={saving} onClick={acceptOffer}>
                {saving ? 'Processing…' : 'Accept latest revision'}
              </button>
            </section>
          )}

          {offer.actions.canWithdraw && (
            <section className="panel action-panel">
              <h2 className="section-title">Withdraw your offer</h2>
              <p className="muted">You can withdraw while the job remains open and the offer has not expired. Withdrawn offers cannot be reactivated.</p>
              <button className="btn btn-outline" type="button" disabled={saving} onClick={() => void withdrawOffer()}>
                {saving ? 'Processing…' : 'Withdraw offer'}
              </button>
            </section>
          )}

          {offer.actions.canCounter && (
            <section className="panel action-panel">
              <h2 className="section-title"><Clock3 size={20} /> Make a counteroffer</h2>
              <p className="muted">Your counter will be added as revision {offer.currentRevision + 1}. The other party must respond before you can make another counter.</p>
              <form className="counter-form" onSubmit={submitCounter}>
                <div className="price-fields">
                  <label className="label">Total (PKR)<input className="field" type="number" min="1" step="1" required value={form.totalPkr} onChange={event => setForm({ ...form, totalPkr: event.target.value })} /></label>
                  <label className="label">Labor<input className="field" type="number" min="0" step="1" required value={form.laborPkr} onChange={event => setForm({ ...form, laborPkr: event.target.value })} /></label>
                  <label className="label">Materials<input className="field" type="number" min="0" step="1" value={form.materialsPkr} onChange={event => setForm({ ...form, materialsPkr: event.target.value })} /></label>
                  <label className="label">Transport<input className="field" type="number" min="0" step="1" value={form.transportPkr} onChange={event => setForm({ ...form, transportPkr: event.target.value })} /></label>
                </div>
                <label className="label">Scope included<textarea className="field" rows={4} minLength={5} maxLength={1500} required value={form.scopeIncluded} onChange={event => setForm({ ...form, scopeIncluded: event.target.value })} /></label>
                <label className="label">Scope excluded (optional)<textarea className="field" rows={3} maxLength={1500} value={form.scopeExcluded} onChange={event => setForm({ ...form, scopeExcluded: event.target.value })} /></label>
                <button className="btn btn-primary" type="submit" disabled={saving}><Send size={16} /> {saving ? 'Sending…' : 'Submit counteroffer'}</button>
              </form>
            </section>
          )}
        </>
      )}
      <style>{`
        .back-link{display:inline-flex;align-items:center;gap:7px;color:var(--maroon);font-weight:700;font-size:14px}
        .offer-heading{display:flex;justify-content:space-between;align-items:center;gap:20px;margin-top:24px}
        .offer-heading h1{color:var(--navy);font-size:clamp(32px,5vw,46px);margin:8px 0}
        .offer-heading p{margin:0}.section-title{display:flex;align-items:center;gap:9px;color:var(--navy);margin:0 0 18px;font-size:21px}
        .revision-list{list-style:none;padding:0;margin:0;display:grid;gap:14px}
        .revision-card{border:1px solid var(--line);border-radius:9px;padding:18px}
        .revision-top{display:flex;justify-content:space-between;gap:12px;color:var(--navy);font-size:17px}
        .revision-meta{font-size:12px;margin:7px 0 14px}
        .price-breakdown{display:flex;flex-wrap:wrap;gap:10px 24px;padding:12px 0;border-block:1px solid var(--line);font-size:13px;color:var(--slate)}
        .price-breakdown span{display:flex;gap:6px}.price-breakdown strong{color:var(--navy)}
        .revision-scope{margin-top:14px;font-size:13px;color:var(--navy)}.revision-scope p{margin:5px 0 0;color:var(--slate);line-height:1.55;white-space:pre-wrap}
        .action-panel{margin-top:16px}.action-panel>p{font-size:14px;line-height:1.6}
        .counter-form{display:grid;gap:16px;margin-top:20px}.price-fields{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.price-fields .label{display:grid;gap:7px}
        .offer-alert{margin-top:20px;padding:14px;border:1px solid #e6b7bc;border-radius:8px;background:#fff2f3;color:#7a1d2b}
        .offer-notice{margin-top:20px;padding:14px;border:1px solid #b9e8e1;border-radius:8px;background:#edf9f7;color:#08786c;font-size:14px}
        @media(max-width:700px){.price-fields{grid-template-columns:repeat(2,1fr)}}
        @media(max-width:500px){.offer-heading{align-items:flex-start;flex-direction:column}.price-fields{grid-template-columns:1fr}}
      `}</style>
    </main>
  );
}
