'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import { launchCategories } from '@/lib/categories';

type JobListing = {
  id: string;
  title: string;
  category: { name: string; slug: string };
  description: string;
  requiredSkills: string[];
  city: string;
  area: string;
  urgency: string;
  budgetMinPaisa: number | null;
  budgetMaxPaisa: number | null;
  publishedAt: string | null;
  _count: { offers: number };
};

type Pagination = { page: number; pageCount: number; total: number };

function formatBudget(min: number | null, max: number | null) {
  if (min === null && max === null) return 'Request a quote';
  const format = (amount: number | null) => amount === null ? '—' : new Intl.NumberFormat('en-PK').format(Math.floor(amount / 100));
  return `PKR ${format(min)}–${format(max)}`;
}

export default function JobsPage() {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [category, setCategory] = useState('');
  const [urgency, setUrgency] = useState('');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [requiredSkill, setRequiredSkill] = useState('');
  const [sort, setSort] = useState('NEWEST');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, pageCount: 1, total: 0 });
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (query.trim()) params.set('query', query.trim());
      if (city) params.set('city', city);
      if (area.trim()) params.set('area', area.trim());
      if (category) params.set('category', category);
      if (urgency) params.set('urgency', urgency);
      if (minBudget) params.set('minBudgetPkr', minBudget);
      if (maxBudget) params.set('maxBudgetPkr', maxBudget);
      if (requiredSkill.trim()) params.set('requiredSkill', requiredSkill.trim());
      params.set('sort', sort);
      params.set('page', String(page));
      try {
        const response = await fetch(`/api/jobs?${params.toString()}`, { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load jobs.');
        if (active) {
          setJobs(result.jobs);
          setPagination(result.pagination);
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load jobs.');
      } finally {
        if (active) setLoading(false);
      }
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, city, area, category, urgency, minBudget, maxBudget, requiredSkill, sort, page]);

  function resetPage(update: () => void) {
    update();
    setPage(1);
  }

  return (
    <main className="jobs-page">
      <section className="jobs-hero">
        <div className="container">
          <h1>Find work that fits.</h1>
          <p>Browse local jobs and send an offer when something feels right.</p>
          <form className="search-bar" onSubmit={event => { event.preventDefault(); document.getElementById('job-results')?.scrollIntoView({ behavior: 'smooth' }); }}>
            <Search size={20} aria-hidden="true" />
            <input aria-label="Search jobs" placeholder="Search by trade or area" value={query} onChange={event => resetPage(() => setQuery(event.target.value))} />
            <button className="btn btn-primary" type="submit">Search</button>
          </form>
        </div>
      </section>
      <section className="section" id="job-results">
        <div className="container jobs-layout">
          <aside className="filter-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><strong>Filter</strong><SlidersHorizontal size={18} /></div>
            <label className="label" htmlFor="city-filter">Location</label>
            <select className="field" id="city-filter" value={city} onChange={event => resetPage(() => setCity(event.target.value))}>
              <option value="">All cities</option><option>Islamabad</option><option>Rawalpindi</option>
            </select>
            <label className="label" htmlFor="area-filter">Area</label>
            <input className="field" id="area-filter" value={area} onChange={event => resetPage(() => setArea(event.target.value))} placeholder="Sector or locality" />
            <label className="label" htmlFor="category-filter">Trade</label>
            <select className="field" id="category-filter" value={category} onChange={event => resetPage(() => setCategory(event.target.value))}>
              <option value="">All services</option>
              {launchCategories.map(item => <option value={item.slug} key={item.slug}>{item.name}</option>)}
            </select>
            <label className="label" htmlFor="urgency-filter">Timing</label>
            <select className="field" id="urgency-filter" value={urgency} onChange={event => resetPage(() => setUrgency(event.target.value))}>
              <option value="">Any timing</option><option value="FLEXIBLE">Flexible</option><option value="SCHEDULED">Scheduled</option><option value="URGENT">Urgent</option>
            </select>
            <span className="label">Budget (PKR)</span>
            <div className="budget-fields">
              <input className="field" aria-label="Minimum budget" type="number" min="0" value={minBudget} onChange={event => resetPage(() => setMinBudget(event.target.value))} placeholder="Min" />
              <input className="field" aria-label="Maximum budget" type="number" min="0" value={maxBudget} onChange={event => resetPage(() => setMaxBudget(event.target.value))} placeholder="Max" />
            </div>
            <label className="label" htmlFor="skill-filter">Required skill</label>
            <input className="field" id="skill-filter" value={requiredSkill} onChange={event => resetPage(() => setRequiredSkill(event.target.value))} placeholder="e.g. leak detection" />
            <div className="filter-note"><CheckCircle2 size={17} /><span>Scope, timing and budget are shown on every request.</span></div>
          </aside>
          <div>
            <div className="results-heading">
              <h2 style={{ margin: '7px 0', color: 'var(--navy)' }}>{pagination.total} jobs</h2>
              <label className="sort-control">Sort by
                <select className="field" aria-label="Sort jobs" value={sort} onChange={event => resetPage(() => setSort(event.target.value))}>
                  <option value="NEWEST">Newest</option><option value="RELEVANT">Most relevant</option>
                </select>
              </label>
            </div>
            {error && <p role="alert" className="muted">{error}</p>}
            {loading && <p role="status" className="muted">Loading jobs…</p>}
            {!loading && !error && <div className="job-list">
              {jobs.map(job => (
                <Link className="job-card" href={`/jobs/${job.id}`} key={job.id}>
                  <div className="job-card-top"><span className="badge">{job.category.name}</span><span className="muted" style={{ fontSize: 12 }}>{job.publishedAt ? new Date(job.publishedAt).toLocaleDateString() : 'Recently'}</span></div>
                  <h3>{job.title}</h3>
                  <p className="job-description">{job.description}</p>
                  {job.requiredSkills.length > 0 && <div className="job-skills">{job.requiredSkills.slice(0, 4).map(skill => <span className="badge" key={skill}>{skill}</span>)}</div>}
                  <div className="job-meta">
                    <span><MapPin size={15} />{job.area}, {job.city}</span>
                    <span>{job.urgency.replaceAll('_', ' ').toLowerCase()}</span>
                    <strong>{formatBudget(job.budgetMinPaisa, job.budgetMaxPaisa)}</strong>
                  </div>
                  <div className="job-card-bottom"><span className="muted" style={{ fontSize: 13 }}>{job._count.offers} offers</span><ArrowRight size={18} color="var(--maroon)" /></div>
                </Link>
              ))}
            </div>}
            {!loading && !error && jobs.length === 0 && <div className="panel" style={{ textAlign: 'center', padding: 40 }}><h3>No matching jobs yet</h3><p className="muted">Try a different search or city.</p></div>}
            {pagination.pageCount > 1 && <div className="pagination">
              <button className="btn btn-secondary" type="button" disabled={page <= 1 || loading} onClick={() => setPage(current => current - 1)}>Previous</button>
              <span className="muted">Page {page} of {pagination.pageCount}</span>
              <button className="btn btn-secondary" type="button" disabled={page >= pagination.pageCount || loading} onClick={() => setPage(current => current + 1)}>Next</button>
            </div>}
          </div>
        </div>
      </section>
      <style>{`
        .jobs-hero{padding:86px 0 70px;background:linear-gradient(120deg,#14080b 0%,#3f121e 65%,#741f35 100%);color:white}
        .jobs-hero h1{font-size:clamp(44px,6vw,72px);letter-spacing:-4px;line-height:1.04;max-width:720px;margin:0 0 16px;font-family:Georgia,serif;font-weight:400}
        .jobs-hero p{color:#e2cfd0;font-size:18px;max-width:610px;line-height:1.7}
        .search-bar{display:flex;align-items:center;gap:12px;background:white;color:var(--slate);border-radius:7px;padding:8px 10px 8px 16px;max-width:700px;margin-top:28px;box-shadow:0 20px 50px rgba(0,0,0,.22)}
        .search-bar input{border:0;outline:0;flex:1;min-width:0}
        .jobs-layout{display:grid;grid-template-columns:230px minmax(0,1fr);gap:30px}
        .filter-panel{height:max-content;display:grid;gap:14px;padding:20px;border:1px solid var(--line);border-radius:8px;background:white}
        .budget-fields{display:grid;grid-template-columns:1fr 1fr;gap:8px}
        .filter-note{display:flex;gap:9px;color:var(--maroon);font-size:12px;line-height:1.5;background:#f7e9e9;padding:12px;border-radius:7px;margin-top:6px}
        .results-heading,.pagination{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px}
        .sort-control{display:flex;align-items:center;gap:8px;color:var(--slate);font-size:13px}.sort-control .field{width:auto;padding:8px 10px}
        .job-list{display:grid;gap:14px}
        .job-card{display:block;border:1px solid var(--line);border-radius:8px;padding:21px;background:white;transition:transform .18s,box-shadow .18s,border-color .18s}
        .job-card:hover{transform:translateY(-3px);border-color:#c88993;box-shadow:0 14px 32px rgba(22,10,13,.1)}
        .job-card-top,.job-card-bottom,.job-meta{display:flex;justify-content:space-between;align-items:center;gap:12px}
        .job-card h3{color:var(--navy);margin:14px 0 8px;font-size:20px}
        .job-description{color:var(--slate);font-size:14px;line-height:1.6;margin:0 0 16px}
        .job-skills{display:flex;flex-wrap:wrap;gap:6px;margin:-4px 0 15px}
        .job-meta{justify-content:flex-start;flex-wrap:wrap;font-size:13px;color:var(--slate)}
        .job-meta span{display:inline-flex;align-items:center;gap:5px}
        .job-meta strong{margin-left:auto;color:var(--maroon)}
        .job-card-bottom{border-top:1px solid var(--line);padding-top:14px;margin-top:16px}
        .pagination{justify-content:flex-end;margin-top:20px}
        @media(max-width:720px){.jobs-layout{grid-template-columns:1fr}.search-bar{align-items:stretch}.search-bar .btn{padding-inline:11px}.job-meta strong{margin-left:0}}
        @media(max-width:380px){.jobs-hero h1{letter-spacing:-2px}.results-heading{align-items:flex-start;flex-direction:column}.pagination{justify-content:space-between}}
      `}</style>
    </main>
  );
}
