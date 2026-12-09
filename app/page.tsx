import Link from 'next/link';
import { ArrowUpRight, ChevronRight, Clock3, Handshake, MapPin, Search, ShieldCheck, Sparkles, Users, Wrench } from 'lucide-react';
import { launchCategories } from '@/lib/categories';

const categoryIcons = [Wrench, Sparkles, ShieldCheck, Handshake, Users, MapPin];

export default function Home() {
  return <main className="home">
    <section className="hero">
      <div className="hero-glow hero-glow-one" />
      <div className="hero-glow hero-glow-two" />
      <div className="container hero-inner">
        <div className="hero-copy">
          <h1>Good work is<br /><em>worth finding.</em></h1>
          <p>Find a skilled person for the job in front of you. Or find the next job that needs your hands.</p>
          <div className="hero-actions"><Link href="/jobs/new" className="btn btn-cream">I need a professional <ArrowUpRight size={17} /></Link><Link href="/jobs" className="text-link light-link">I&apos;m looking for work <ChevronRight size={16} /></Link></div>
        </div>
        <div className="hero-art" aria-label="KAARIGAR marketplace preview">
          <div className="hero-orbit" />
          <div className="request-card">
            <div className="request-top"><span className="status-pill">New request</span><span className="request-time">Just now</span></div>
            <h2>Kitchen sink repair</h2><p className="muted">Plumbing · F-10, Islamabad</p>
            <div className="request-details"><span><Clock3 size={15} /> Flexible timing</span><span><Users size={15} /> 1 professional</span></div>
            <div className="request-divider" />
            <div className="request-footer"><div><small>Estimated budget</small><strong>PKR 2,000–4,000</strong></div><div className="offer-count">4<br /><small>offers</small></div></div>
          </div>
        </div>
      </div>
    </section>

    <section className="intro-section section">
      <div className="container intro-grid"><div><h2>Less searching.<br /><span>More getting done.</span></h2></div><div><p className="intro-lead">The people who keep homes, businesses and neighborhoods moving.</p><p className="muted body-copy">Tell us what you need, see who can help, and choose the person who feels right.</p><Link href="/jobs" className="underlined-link">See available work <ArrowUpRight size={16} /></Link></div></div>
    </section>

    <section className="services-section section" id="services"><div className="container"><div className="section-heading-row"><div><h2>Whatever the job,<br /><span>there&apos;s a way forward.</span></h2></div><Link href="/jobs/new" className="underlined-link">Post a request <ArrowUpRight size={16} /></Link></div><div className="service-grid">{launchCategories.slice(0, 6).map((category, index) => { const Icon = categoryIcons[index]; return <Link href={`/jobs/new?category=${category.slug}`} className="service-tile" key={category.slug}><span className="service-icon"><Icon size={22} /></span><h3>{category.name}</h3><p>{category.description}</p><ArrowUpRight className="tile-arrow" size={18} /></Link>; })}</div></div></section>

    <section className="steps-section section" id="how-it-works"><div className="container"><div className="center-heading"><h2>Good work,<br /><span>without the runaround.</span></h2></div><div className="steps-grid">{[{ number: '01', title: 'Say what you need', text: 'Share the details, location and timing.' }, { number: '02', title: 'Meet your match', text: 'Compare people, pricing and experience.' }, { number: '03', title: 'Get it done', text: 'Agree the scope and get the work finished.' }].map(step => <div className="step" key={step.number}><span>{step.number}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></div>)}</div></div></section>

    <section className="provider-banner"><div className="container provider-inner"><div><h2>Your next opportunity<br /><em>is closer than you think.</em></h2><p>Show what you do well. Find work that respects your time.</p></div><Link href="/provider" className="btn btn-cream">Start as a provider <ArrowUpRight size={17} /></Link></div></section>

    <section className="trust-section section"><div className="container trust-grid"><div><h2>Good work is built<br /><span>on trust.</span></h2><p className="muted body-copy">Keep the important things visible: who you&apos;re working with, what&apos;s included, and what happens next.</p></div><div className="trust-points">{[{ icon: Search, title: 'Details first', text: 'Clear requests lead to clear expectations.' }, { icon: ShieldCheck, title: 'Trust, honestly', text: 'Verification is transparent.' }, { icon: MapPin, title: 'Local matters', text: 'Start with people who know your area.' }].map(point => <div className="trust-point" key={point.title}><span><point.icon size={20} /></span><div><h3>{point.title}</h3><p>{point.text}</p></div></div>)}</div></div></section>
  </main>;
}
