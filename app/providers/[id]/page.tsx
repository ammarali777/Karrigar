'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeft, MapPin, Star } from 'lucide-react';

type ProviderDetails = {
  id: string;
  name: string;
  title: string | null;
  bio: string | null;
  city: string | null;
  area: string | null;
  yearsExperience: number;
  averageRating: number;
  reviewCount: number;
  workingDays: string[];
  workingHours: string | null;
  emergencyAvailable: boolean;
  pricingModel: string | null;
  fixedPricePaisa: number | null;
  hourlyRatePaisa: number | null;
  projectRatePaisa: number | null;
  skills: { name: string; slug: string }[];
  reviews: { rating: number; comment: string | null; createdAt: string; author: { name: string } }[];
};

export default function ProviderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [provider, setProvider] = useState<ProviderDetails | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`/api/providers/${id}`, { cache: 'no-store' })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load this professional.');
        if (active) setProvider(result.provider);
      })
      .catch(cause => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load this professional.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (loading) return <main className="container provider-detail"><p role="status">Loading professional profile…</p></main>;
  if (!provider) return <main className="container provider-detail"><Link href="/providers" className="provider-back"><ArrowLeft size={16} /> All professionals</Link><p role="alert">{error || 'Professional not found.'}</p></main>;
  const pricingAmount = provider.pricingModel === 'HOURLY' ? provider.hourlyRatePaisa
    : provider.pricingModel === 'FIXED' ? provider.fixedPricePaisa
      : provider.pricingModel === 'PER_PROJECT' ? provider.projectRatePaisa
        : null;

  return (
    <main className="container provider-detail">
      <Link href="/providers" className="provider-back"><ArrowLeft size={16} /> All professionals</Link>
      <section className="provider-profile panel">
        <div className="provider-profile-header">
          <span className="provider-avatar">{provider.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}</span>
          <div><div className="eyebrow">Verified professional</div><h1>{provider.name}</h1><p className="muted">{provider.title || provider.skills[0]?.name}</p></div>
        </div>
        <div className="profile-facts">
          <span><MapPin size={16} />{[provider.area, provider.city].filter(Boolean).join(', ') || 'Location not listed'}</span>
          <span>{provider.yearsExperience} years experience</span>
          <span>{provider.reviewCount ? <><Star size={15} fill="currentColor" /> {provider.averageRating.toFixed(1)} · {provider.reviewCount} reviews</> : 'No customer reviews yet'}</span>
        </div>
        {provider.bio && <p className="profile-bio">{provider.bio}</p>}
        <div className="profile-skills">{provider.skills.map(skill => <span className="badge" key={skill.slug}>{skill.name}</span>)}</div>
        <div className="profile-pricing"><strong>Pricing</strong><span>{provider.pricingModel ? provider.pricingModel.replaceAll('_', ' ').toLowerCase() : 'Discuss with professional'}{pricingAmount !== null ? ` · ${new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(pricingAmount / 100)}` : ''}</span></div>
        <div className="profile-availability"><strong>Availability</strong><span>{provider.workingDays.length ? provider.workingDays.map(day => day.toLowerCase()).join(', ') : 'Not specified'}</span><span>{provider.workingHours || 'Hours not specified'}</span><span>{provider.emergencyAvailable ? 'Emergency service available' : 'Emergency service not listed'}</span></div>
      </section>
      <section className="provider-reviews">
        <h2>Customer reviews</h2>
        {provider.reviews.length ? <div className="review-list">{provider.reviews.map((review, index) => <article className="panel review-card" key={`${review.createdAt}-${index}`}><div className="review-heading"><strong>{review.author.name}</strong><span><Star size={14} fill="currentColor" /> {review.rating}/5</span></div>{review.comment ? <p>{review.comment}</p> : <p className="muted">The customer left a rating without a written comment.</p>}<small className="muted">{new Date(review.createdAt).toLocaleDateString()}</small></article>)}</div> : <div className="panel muted">Verified reviews from completed jobs will appear here.</div>}
      </section>
      <style>{`
        .provider-detail{max-width:900px;padding-top:42px;padding-bottom:72px}
        .provider-back{display:inline-flex;align-items:center;gap:7px;color:var(--maroon);font-size:14px;font-weight:700}
        .provider-profile{margin-top:24px;display:grid;gap:20px}
        .provider-profile-header{display:flex;align-items:center;gap:16px}
        .provider-avatar{display:grid;place-items:center;flex:none;width:64px;height:64px;border-radius:20px;background:#f7e9e9;color:var(--maroon);font-size:20px;font-weight:800}
        .provider-profile h1{color:var(--navy);font-size:clamp(30px,5vw,44px);margin:6px 0}
        .provider-profile-header p{margin:0}
        .profile-facts{display:flex;flex-wrap:wrap;gap:12px 22px;color:var(--slate);font-size:13px}
        .profile-facts span{display:inline-flex;align-items:center;gap:6px}
        .profile-bio{color:var(--slate);line-height:1.7;white-space:pre-wrap}
        .profile-skills{display:flex;gap:7px;flex-wrap:wrap}
        .profile-availability{display:grid;gap:7px;border-top:1px solid var(--line);padding-top:16px;color:var(--slate);font-size:13px}
        .profile-pricing{display:grid;gap:7px;border-top:1px solid var(--line);padding-top:16px;color:var(--slate);font-size:13px}
        .profile-availability strong{color:var(--navy)}
        .profile-pricing strong{color:var(--navy)}
        .provider-reviews{margin-top:34px}
        .provider-reviews h2{color:var(--navy)}
        .review-list{display:grid;gap:10px}
        .review-card{display:grid;gap:9px}
        .review-heading{display:flex;justify-content:space-between;gap:12px;color:var(--navy)}
        .review-heading span{display:flex;align-items:center;gap:4px;color:#946500}
        .review-card p{margin:0;color:var(--slate);font-size:14px;line-height:1.6}
        .review-card small{font-size:11px}
        @media(max-width:420px){.provider-profile-header{align-items:flex-start}.provider-avatar{width:52px;height:52px;border-radius:16px}}
      `}</style>
    </main>
  );
}
