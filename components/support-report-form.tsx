'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

export function SupportReportForm() {
  const router = useRouter();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submittedId, setSubmittedId] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, description, bookingId }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string'
          ? result.error
          : 'Your report could not be submitted.');
        return;
      }
      if (typeof result !== 'object' || result === null || !('caseId' in result) || typeof result.caseId !== 'string') {
        setError('The report was saved, but its reference could not be confirmed. Refresh your workspace before resubmitting.');
        return;
      }
      setSubmittedId(result.caseId);
      setSubject('');
      setDescription('');
      setBookingId('');
      router.refresh();
    } catch {
      setError('The report request could not reach the server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    {submittedId && <div className="admin-action-success" role="status">Your report was submitted. Reference: {submittedId}</div>}
    <form className="support-report-form" onSubmit={submit}>
      <label className="label" htmlFor="support-subject">Subject
        <input className="field" id="support-subject" value={subject} onChange={event => setSubject(event.target.value)} minLength={5} maxLength={160} required />
      </label>
      <label className="label" htmlFor="support-booking">Booking ID (optional)
        <input className="field" id="support-booking" value={bookingId} onChange={event => setBookingId(event.target.value)} maxLength={64} />
      </label>
      <label className="label" htmlFor="support-description">Describe the issue
        <textarea className="field" id="support-description" value={description} onChange={event => setDescription(event.target.value)} minLength={15} maxLength={3000} rows={6} required />
      </label>
      {error && <div className="provider-application-error" role="alert">{error}</div>}
      <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit report'}</button>
    </form>
    </>
  );
}
