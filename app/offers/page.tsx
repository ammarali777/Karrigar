'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Clock3, MessageSquareQuote } from 'lucide-react';

type OfferSummary = {
  id: string;
  status: string;
  currentRevision: number;
  expiresAt: string | null;
  job: { id: string; title: string; status: string; currency: string };
  provider: { name: string };
  latestRevision: { totalPaisa: number } | null;
};

function formatPrice(paisa: number, currency: string) {
  return new Intl.NumberFormat('en-PK', { style: 'currency', currency, maximumFractionDigits: 0 }).format(paisa / 100);
}

export default function OffersPage() {
  const [offers, setOffers] = useState<OfferSummary[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/offers')
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load offers.');
        setOffers(result.offers);
      })
      .catch(cause => setError(cause instanceof Error ? cause.message : 'Unable to load offers.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="container" style={{ maxWidth: 900, padding: '42px 0 72px' }}>
      <Link href="/dashboard" className="back-link"><ArrowLeft size={16} /> Back to workspace</Link>
      <div style={{ marginTop: 24 }}>
        <div className="eyebrow">Negotiations</div>
        <h1 style={{ color: 'var(--navy)', fontSize: 'clamp(34px,5vw,48px)', margin: '8px 0' }}>Offers and counteroffers</h1>
        <p className="muted">Review the latest terms and open an offer to see every revision.</p>
      </div>
      {loading && <p role="status" className="panel">Loading offers…</p>}
      {error && <div role="alert" className="offer-alert">{error}</div>}
      {!loading && !error && offers.length === 0 && (
        <div className="panel" style={{ marginTop: 24 }}>
          <h2 style={{ color: 'var(--navy)', marginTop: 0 }}>No offers yet</h2>
          <p className="muted">Offers you send or receive will appear here with their complete negotiation history.</p>
          <Link className="btn btn-primary" href="/jobs">Browse jobs <ArrowRight size={16} /></Link>
        </div>
      )}
      <div style={{ display: 'grid', gap: 12, marginTop: 24 }}>
        {offers.map(offer => (
          <Link className="offer-summary panel" href={`/offers/${offer.id}`} key={offer.id}>
            <div>
              <span className="badge">{offer.status.replaceAll('_', ' ')}</span>
              <h2>{offer.job.title}</h2>
              <p className="muted">{offer.provider.name} · Revision {offer.currentRevision}</p>
            </div>
            <div className="offer-summary-end">
              {offer.latestRevision && <strong>{formatPrice(offer.latestRevision.totalPaisa, offer.job.currency)}</strong>}
              <span><MessageSquareQuote size={15} /> History <ArrowRight size={15} /></span>
            </div>
          </Link>
        ))}
      </div>
      <style>{`
        .back-link{display:inline-flex;align-items:center;gap:7px;color:var(--maroon);font-weight:700;font-size:14px}
        .offer-summary{display:flex;justify-content:space-between;align-items:center;gap:16px;transition:border-color .15s,transform .15s}
        .offer-summary:hover{border-color:var(--maroon);transform:translateY(-1px)}
        .offer-summary h2{color:var(--navy);font-size:19px;margin:12px 0 5px}
        .offer-summary p{margin:0;font-size:13px}
        .offer-summary-end{display:grid;justify-items:end;gap:10px;white-space:nowrap;color:var(--navy)}
        .offer-summary-end span{display:inline-flex;align-items:center;gap:6px;color:var(--maroon);font-size:13px;font-weight:700}
        .offer-alert{margin-top:24px;padding:14px;border:1px solid #e6b7bc;border-radius:8px;background:#fff2f3;color:#7a1d2b}
        @media(max-width:600px){.offer-summary{align-items:flex-start;flex-direction:column}.offer-summary-end{justify-items:start}}
      `}</style>
    </main>
  );
}
