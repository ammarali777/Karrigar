'use client';

import { useEffect, useState } from 'react';

type Booking = {
  id: string;
  jobId: string;
  title: string;
  city: string;
  area: string;
  status: string;
  amountPaisa: number;
  currency: string;
  createdAt: string;
  otherParty: string;
  reviewedByMe: boolean;
};

export function BookingList({ role }: { role: 'CUSTOMER' | 'PROVIDER' }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [ratings, setRatings] = useState<Record<string, string>>({});
  const [comments, setComments] = useState<Record<string, string>>({});

  async function loadBookings() {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/bookings', { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to load bookings.');
      setBookings(result.bookings);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load bookings.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadBookings(); }, []);

  async function transition(booking: Booking, action: 'START_WORK' | 'REQUEST_COMPLETION' | 'CONFIRM_COMPLETION' | 'CANCEL') {
    if (action === 'CANCEL' && !window.confirm('Cancel this confirmed booking? The job will not reopen.')) return;
    setSavingId(booking.id);
    setError('');
    try {
      const response = await fetch(`/api/bookings/${booking.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to update booking.');
      await loadBookings();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update booking.');
    } finally {
      setSavingId('');
    }
  }

  async function submitReview(booking: Booking, event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingId(booking.id);
    setError('');
    try {
      const response = await fetch(`/api/bookings/${booking.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: ratings[booking.id] || '5', comment: comments[booking.id] || undefined }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to submit review.');
      await loadBookings();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to submit review.');
    } finally {
      setSavingId('');
    }
  }

  const formatPrice = (amount: number, currency: string) =>
    new Intl.NumberFormat('en-PK', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount / 100);

  return (
    <section className="booking-section">
      <div className="booking-heading">
        <div><div className="eyebrow">Confirmed work</div><h2>Bookings</h2></div>
        <button className="btn btn-outline" type="button" onClick={() => void loadBookings()} disabled={loading}>Refresh</button>
      </div>
      {error && <p className="booking-error" role="alert">{error}</p>}
      {loading && <p className="muted" role="status">Loading bookings…</p>}
      {!loading && bookings.length === 0 && <div className="panel muted">Accepted offers will appear here with their work status and next steps.</div>}
      <div className="booking-list">
        {bookings.map(booking => {
          const working = savingId === booking.id;
          return (
            <article className="booking-card panel" key={booking.id}>
              <div className="booking-card-top">
                <div><span className="badge">{booking.status.replaceAll('_', ' ')}</span><h3>{booking.title}</h3><p className="muted">{booking.area}, {booking.city} · With {booking.otherParty}</p></div>
                <strong>{formatPrice(booking.amountPaisa, booking.currency)}</strong>
              </div>
              <div className="booking-actions">
                {role === 'PROVIDER' && booking.status === 'CONFIRMED' && <button className="btn btn-primary" type="button" onClick={() => void transition(booking, 'START_WORK')} disabled={working}>Start work</button>}
                {role === 'PROVIDER' && booking.status === 'IN_PROGRESS' && <button className="btn btn-primary" type="button" onClick={() => void transition(booking, 'REQUEST_COMPLETION')} disabled={working}>Mark work ready</button>}
                {role === 'CUSTOMER' && booking.status === 'COMPLETION_PENDING' && <button className="btn btn-primary" type="button" onClick={() => void transition(booking, 'CONFIRM_COMPLETION')} disabled={working}>Confirm completion</button>}
                {booking.status === 'CONFIRMED' && <button className="btn btn-outline" type="button" onClick={() => void transition(booking, 'CANCEL')} disabled={working}>Cancel booking</button>}
                {role === 'CUSTOMER' && booking.status === 'COMPLETED' && !booking.reviewedByMe && (
                  <form className="review-form" onSubmit={event => void submitReview(booking, event)}>
                    <label className="label" htmlFor={`rating-${booking.id}`}>Rate the professional</label>
                    <select className="field" id={`rating-${booking.id}`} value={ratings[booking.id] || '5'} onChange={event => setRatings(current => ({ ...current, [booking.id]: event.target.value }))}>
                      <option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Okay</option><option value="2">2 — Poor</option><option value="1">1 — Very poor</option>
                    </select>
                    <label className="label" htmlFor={`comment-${booking.id}`}>Review (optional)</label>
                    <textarea className="field" id={`comment-${booking.id}`} maxLength={1000} rows={3} value={comments[booking.id] || ''} onChange={event => setComments(current => ({ ...current, [booking.id]: event.target.value }))} placeholder="Share a helpful note about the completed work." />
                    <button className="btn btn-primary" type="submit" disabled={working}>{working ? 'Saving…' : 'Submit review'}</button>
                  </form>
                )}
                {role === 'CUSTOMER' && booking.status === 'COMPLETED' && booking.reviewedByMe && <span className="muted">Review submitted</span>}
              </div>
            </article>
          );
        })}
      </div>
      <style>{`
        .booking-section{margin-top:42px}
        .booking-heading{display:flex;justify-content:space-between;align-items:center;gap:14px;margin-bottom:16px}
        .booking-heading h2{color:var(--navy);margin:7px 0}
        .booking-list{display:grid;gap:12px}
        .booking-card{display:grid;gap:16px}
        .booking-card-top{display:flex;justify-content:space-between;gap:16px}
        .booking-card h3{color:var(--navy);margin:10px 0 4px}
        .booking-card p{margin:0;font-size:13px}
        .booking-card-top>strong{color:var(--navy);white-space:nowrap}
        .booking-actions{display:flex;align-items:flex-start;gap:10px;flex-wrap:wrap}
        .review-form{display:grid;gap:9px;width:min(100%,520px);border-top:1px solid var(--line);padding-top:16px}
        .booking-error{padding:12px;border-radius:8px;background:#fff2f3;color:#7a1d2b}
        @media(max-width:520px){.booking-card-top{flex-direction:column}.booking-card-top>strong{white-space:normal}}
      `}</style>
    </section>
  );
}
