'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { launchCategories } from '@/lib/categories';

type Provider = {
  id: string;
  name: string;
  title: string | null;
  bio: string | null;
  city: string | null;
  area: string | null;
  yearsExperience: number;
  averageRating: number;
  reviewCount: number;
  skills: { name: string; slug: string }[];
};

export default function ProvidersPage() {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [pageCount, setPageCount] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({ page: String(page) });
      if (query.trim()) params.set('query', query.trim());
      if (city) params.set('city', city);
      if (category) params.set('category', category);
      try {
        const response = await fetch(`/api/providers?${params}`, { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load professionals.');
        if (active) {
          setProviders(result.providers);
          setPageCount(result.pagination.pageCount);
          setTotal(result.pagination.total);
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load professionals.');
      } finally {
        if (active) setLoading(false);
      }
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, city, category, page]);

  return (
    <main className="container providers-page">
      <header className="providers-heading">
        <div className="eyebrow">Verified professionals</div>
        <h1>Find someone for the job.</h1>
        <p className="muted">Browse available professionals with verified marketplace profiles and real customer reviews.</p>
        <div className="provider-filters">
          <label className="provider-search"><Search size={18} /><input aria-label="Search professionals" placeholder="Trade, name or area" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} /></label>
          <select className="field" aria-label="Filter by city" value={city} onChange={event => { setCity(event.target.value); setPage(1); }}>
            <option value="">All cities</option><option>Islamabad</option><option>Rawalpindi</option>
          </select>
          <select className="field" aria-label="Filter by trade" value={category} onChange={event => { setCategory(event.target.value); setPage(1); }}>
            <option value="">All services</option>{launchCategories.map(item => <option value={item.slug} key={item.slug}>{item.name}</option>)}
          </select>
        </div>
      </header>
      <div className="provider-result-heading"><h2>{total} professionals</h2><span className="muted">Verified and available</span></div>
      {error && <p role="alert" className="muted">{error}</p>}
      {loading && <p role="status" className="muted">Loading professionals…</p>}
      {!loading && !error && providers.length === 0 && <div className="panel provider-empty"><h2>No matching professionals yet</h2><p className="muted">Try another search or check back later as new providers are verified.</p></div>}
      {!loading && !error && <div className="provider-grid">{providers.map(provider => (
        <Link href={`/providers/${provider.id}`} className="provider-card" key={provider.id}>
          <div className="provider-card-top"><span className="provider-initials">{provider.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()}</span><div><h3>{provider.name}</h3><span className="muted">{provider.title || provider.skills[0]?.name || 'Verified professional'}</span></div></div>
          <p className="provider-card-bio">{provider.bio || 'This professional has not added a profile description yet.'}</p>
          <div className="provider-card-meta">
            <span><MapPin size={15} />{[provider.area, provider.city].filter(Boolean).join(', ') || 'Location not listed'}</span>
            <span>{provider.yearsExperience} years experience</span>
          </div>
          <div className="provider-card-bottom">
            <span>{provider.reviewCount ? `★ ${provider.averageRating.toFixed(1)} · ${provider.reviewCount} ${provider.reviewCount === 1 ? 'review' : 'reviews'}` : 'No customer reviews yet'}</span>
            <span className="provider-open">View profile <ArrowRight size={15} /></span>
          </div>
          <div className="provider-skills">{provider.skills.map(skill => <span className="badge" key={skill.slug}>{skill.name}</span>)}</div>
        </Link>
      ))}</div>}
      {pageCount > 1 && <div className="provider-pagination"><button className="btn btn-outline" type="button" disabled={page <= 1 || loading} onClick={() => setPage(current => current - 1)}>Previous</button><span className="muted">Page {page} of {pageCount}</span><button className="btn btn-outline" type="button" disabled={page >= pageCount || loading} onClick={() => setPage(current => current + 1)}>Next</button></div>}
      <style>{`
        .providers-page{padding-top:56px;padding-bottom:76px}
        .providers-heading{max-width:780px}
        .providers-heading h1{font-size:clamp(36px,6vw,58px);letter-spacing:-2px;color:var(--navy);margin:10px 0}
        .providers-heading>p{line-height:1.6}
        .provider-filters{display:grid;grid-template-columns:minmax(220px,1fr) repeat(2,minmax(170px,220px));gap:10px;margin-top:24px}
        .provider-search{display:flex;align-items:center;gap:10px;border:1px solid var(--line);border-radius:8px;padding:0 12px;color:var(--slate);background:white}
        .provider-search input{border:0;outline:0;min-width:0;width:100%;height:44px;background:transparent}
        .provider-result-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:40px 0 16px}
        .provider-result-heading h2{color:var(--navy);margin:0}
        .provider-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
        .provider-card{display:grid;gap:14px;padding:20px;border:1px solid var(--line);border-radius:12px;background:white;color:inherit;text-decoration:none}
        .provider-card:hover{border-color:#c88993;box-shadow:0 14px 32px rgba(22,10,13,.08)}
        .provider-card-top{display:flex;align-items:center;gap:12px}
        .provider-card-top h3{color:var(--navy);margin:0 0 4px}
        .provider-initials{display:grid;place-items:center;flex:none;width:46px;height:46px;border-radius:14px;background:#f7e9e9;color:var(--maroon);font-weight:800}
        .provider-card-bio{color:var(--slate);font-size:14px;line-height:1.55;margin:0}
        .provider-card-meta,.provider-card-bottom{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--slate)}
        .provider-card-meta span,.provider-open{display:inline-flex;align-items:center;gap:5px}
        .provider-card-bottom{border-top:1px solid var(--line);padding-top:12px}
        .provider-open{color:var(--maroon);font-weight:700}
        .provider-skills{display:flex;gap:6px;flex-wrap:wrap}
        .provider-empty{text-align:center;padding:36px}
        .provider-empty h2{color:var(--navy)}
        .provider-pagination{display:flex;justify-content:flex-end;align-items:center;gap:14px;margin-top:20px}
        @media(max-width:760px){.provider-filters{grid-template-columns:1fr}.provider-grid{grid-template-columns:1fr}}
        @media(max-width:400px){.provider-result-heading{align-items:flex-start;flex-direction:column}.provider-pagination{justify-content:space-between}}
      `}</style>
    </main>
  );
}
