'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeft, Clock3, MapPin, ShieldCheck } from 'lucide-react';
import { OfferForm } from '@/components/offer-form';

type JobDetails = {
  id: string;
  title: string;
  category: string;
  subcategory: string | null;
  description: string;
  requiredSkills: string[];
  additionalRequirements: string | null;
  scheduledAt: string | null;
  photos: { id: string; url: string }[];
  city: string;
  area: string;
  urgency: string;
  status: string;
  jobType: string;
  workerCount: number;
  applicants: number;
  posted: string;
  expiresAt: string;
  budgetMinPaisa: number | null;
  budgetMaxPaisa: number | null;
  canAcceptOffers: boolean;
};

function formatBudget(min: number | null, max: number | null) {
  if (min === null && max === null) return 'Request a quote';
  const format = (amount: number | null) => amount === null ? '—' : new Intl.NumberFormat('en-PK').format(Math.floor(amount / 100));
  return `PKR ${format(min)}–${format(max)}`;
}

export default function JobDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [job, setJob] = useState<JobDetails | null>(null);
  const [jobLoading, setJobLoading] = useState(true);
  const [jobError, setJobError] = useState('');

  useEffect(() => {
    let active = true;
    setJob(null);
    setJobError('');
    setJobLoading(true);
    fetch(`/api/jobs/${id}`, { cache: 'no-store' })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load this job.');
        if (active) setJob(result.job);
      })
      .catch(cause => {
        if (active) setJobError(cause instanceof Error ? cause.message : 'Unable to load this job.');
      })
      .finally(() => {
        if (active) setJobLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  if (jobLoading) return <main className="container" style={{ maxWidth: 1000, padding: '42px 0 72px' }}><p role="status">Loading job…</p></main>;
  if (!job) return <main className="container" style={{ maxWidth: 1000, padding: '42px 0 72px' }}><Link href="/jobs" className="back-link"><ArrowLeft size={16} /> Back to all jobs</Link><p role="alert" style={{ marginTop: 24 }}>{jobError || 'Job not found.'}</p></main>;

  return (
    <main className="container job-details-page" style={{ maxWidth: 1000, padding: '42px 0 72px' }}>
      <Link href="/jobs" className="back-link"><ArrowLeft size={16} /> Back to all jobs</Link>
      <div className="details-grid">
        <article>
          <div className="eyebrow">{job.category}{job.subcategory ? ` · ${job.subcategory}` : ''} · {new Date(job.posted).toLocaleDateString()}</div>
          <h1 className="job-title">{job.title}</h1>
          <div className="detail-location"><MapPin size={17} />{job.area}, {job.city}<span>·</span><Clock3 size={17} />{job.urgency}</div>
          <div className="panel" style={{ marginTop: 28 }}>
            <h2 className="section-title">What the customer needs</h2>
            <p className="detail-copy">{job.description}</p>
            {job.requiredSkills.length > 0 && <div className="detail-extra"><strong>Required skills</strong><div className="skill-list">{job.requiredSkills.map(skill => <span className="badge" key={skill}>{skill}</span>)}</div></div>}
            {job.additionalRequirements && <div className="detail-extra"><strong>Additional requirements</strong><p className="detail-copy">{job.additionalRequirements}</p></div>}
            {job.photos.length > 0 && <div className="detail-extra"><strong>Job photos</strong><div className="job-photo-grid">{job.photos.map((photo, index) => <img src={photo.url} alt={`Photo ${index + 1} for ${job.title}`} key={photo.id} />)}</div></div>}
            <div className="detail-facts">
              <span><strong>Budget</strong>{formatBudget(job.budgetMinPaisa, job.budgetMaxPaisa)}</span>
              <span><strong>Offers</strong>{job.applicants} providers applied</span>
              <span><strong>Workers</strong>{job.workerCount} {job.workerCount === 1 ? 'professional' : 'workers'}</span>
              <span><strong>Preferred completion</strong>{job.scheduledAt ? new Date(job.scheduledAt).toLocaleDateString() : 'Flexible'}</span>
              <span><strong>Status</strong>{job.status.replaceAll('_', ' ').toLowerCase()}</span>
            </div>
          </div>
        </article>
        <aside>
          <div className="apply-card">
            <div className="eyebrow">{job.canAcceptOffers ? 'Ready to help?' : 'Job status'}</div>
            <h2>{job.canAcceptOffers ? 'Send your offer' : 'No longer accepting offers'}</h2>
            {job.canAcceptOffers
              ? <><p className="muted">Break down your quote and clearly state what the work includes. Each later response will be saved as a new revision.</p><OfferForm jobId={id} /></>
              : job.status === 'DRAFT'
                ? <><p className="muted">This draft is not visible to providers.</p><Link className="btn btn-primary" href={`/jobs/${job.id}/edit`}>Continue editing</Link></>
                : <p className="muted">This request remains available to its customer and participating providers.</p>}
            <div className="apply-trust"><ShieldCheck size={16} /> Never pay to apply. Keep payment and scope clear.</div>
          </div>
        </aside>
      </div>
      <style>{`
        .back-link{display:inline-flex;align-items:center;gap:7px;color:var(--teal);font-weight:700;font-size:14px}
        .details-grid{display:grid;grid-template-columns:minmax(0,1fr) 350px;gap:28px;margin-top:28px}
        .job-title{font-size:clamp(34px,5vw,52px);letter-spacing:-2px;color:var(--navy);margin:12px 0}
        .section-title{color:var(--navy);margin-top:0}
        .detail-location{display:flex;align-items:center;gap:8px;color:var(--slate);font-size:14px}
        .detail-copy{color:var(--slate);line-height:1.8}
        .detail-extra{margin-top:18px}.detail-extra>strong{display:block;color:var(--navy);font-size:13px;margin-bottom:8px}.detail-extra .detail-copy{margin:0;white-space:pre-wrap}
        .skill-list{display:flex;flex-wrap:wrap;gap:7px}
        .job-photo-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px}.job-photo-grid img{width:100%;height:130px;object-fit:cover;border-radius:9px;border:1px solid var(--line)}
        .detail-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;border-top:1px solid var(--line);margin-top:24px;padding-top:20px}
        .detail-facts span{display:grid;gap:5px;color:var(--slate);font-size:13px;overflow-wrap:anywhere}
        .detail-facts strong{color:var(--navy);font-size:12px;text-transform:uppercase;letter-spacing:.08em}
        .apply-card{padding:24px;border:1px solid #b9e8e1;border-radius:18px;background:linear-gradient(145deg,#fff,#f1fbf9);box-shadow:0 16px 38px rgba(15,157,138,.1)}
        .apply-card h2{color:var(--navy);margin:8px 0}
        .apply-trust{display:flex;gap:7px;align-items:center;border-top:1px solid #cdeae5;margin-top:20px;padding-top:16px;color:#08786c;font-size:12px}
        @media(max-width:760px){.details-grid{grid-template-columns:1fr}}
        @media(max-width:390px){.job-details-page{padding-inline:16px!important}.detail-facts{grid-template-columns:1fr}}
      `}</style>
    </main>
  );
}
