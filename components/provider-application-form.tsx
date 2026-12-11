'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { launchCategories } from '@/lib/categories';
import {
  providerApplicationDraftSchema,
  providerApplicationSchema,
  providerAvailabilityStepSchema,
  providerProfessionalStepSchema,
} from '@/lib/validation';

type Weekday = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
type ApplicationValues = {
  professionalTitle: string;
  accountType: 'INDIVIDUAL' | 'CONTRACTOR' | 'BUSINESS';
  bio: string;
  yearsExperience: string;
  categorySlugs: string[];
  province: string;
  city: string;
  area: string;
  serviceAreas: string;
  maxTravelDistanceKm: string;
  remoteServiceAvailable: boolean;
  workingDays: Weekday[];
  workingHours: string;
  workSchedule: 'FULL_TIME' | 'PART_TIME';
  emergencyAvailable: boolean;
  pricingModel: 'FIXED' | 'HOURLY' | 'PER_PROJECT' | 'NEGOTIABLE';
  fixedPricePkr: string;
  hourlyRatePkr: string;
  projectRatePkr: string;
  portfolioDescription: string;
};

const initialValues: ApplicationValues = {
  professionalTitle: '',
  accountType: 'INDIVIDUAL',
  bio: '',
  yearsExperience: '',
  categorySlugs: [],
  province: '',
  city: '',
  area: '',
  serviceAreas: '',
  maxTravelDistanceKm: '',
  remoteServiceAvailable: false,
  workingDays: [],
  workingHours: '',
  workSchedule: 'FULL_TIME',
  emergencyAvailable: false,
  pricingModel: 'NEGOTIABLE',
  fixedPricePkr: '',
  hourlyRatePkr: '',
  projectRatePkr: '',
  portfolioDescription: '',
};

const draftKey = 'kaarigar-provider-application-draft';
const steps = ['Professional profile', 'Coverage & availability', 'Review'];
const weekdays: { value: Weekday; label: string }[] = [
  { value: 'MONDAY', label: 'Mon' },
  { value: 'TUESDAY', label: 'Tue' },
  { value: 'WEDNESDAY', label: 'Wed' },
  { value: 'THURSDAY', label: 'Thu' },
  { value: 'FRIDAY', label: 'Fri' },
  { value: 'SATURDAY', label: 'Sat' },
  { value: 'SUNDAY', label: 'Sun' },
];

export function ProviderApplicationForm() {
  const router = useRouter();
  const [values, setValues] = useState(initialValues);
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (!saved) return;
      const parsed: unknown = JSON.parse(saved);
      if (typeof parsed !== 'object' || parsed === null || !('values' in parsed)) return;
      const draft = providerApplicationDraftSchema.safeParse(parsed.values);
      if (!draft.success) {
        setError('The saved application draft contains invalid data and could not be restored.');
        return;
      }
      setValues(current => ({ ...current, ...draft.data }));
      if ('step' in parsed && typeof parsed.step === 'number' && Number.isInteger(parsed.step)) {
        setStep(Math.min(Math.max(parsed.step, 0), steps.length - 1));
      }
    } catch {
      setError('The saved application draft could not be restored.');
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        localStorage.setItem(draftKey, JSON.stringify({ values, step }));
        setDraftSaved(true);
      } catch {
        setDraftSaved(false);
        setError('Your application progress could not be saved in this browser.');
      }
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [values, step]);

  function update<K extends keyof ApplicationValues>(key: K, value: ApplicationValues[K]) {
    setValues(current => ({ ...current, [key]: value }));
  }

  function toggleCategory(slug: string) {
    update('categorySlugs', values.categorySlugs.includes(slug)
      ? values.categorySlugs.filter(item => item !== slug)
      : [...values.categorySlugs, slug]);
  }

  function toggleDay(day: Weekday) {
    update('workingDays', values.workingDays.includes(day)
      ? values.workingDays.filter(item => item !== day)
      : [...values.workingDays, day]);
  }

  function validateStep() {
    const result = step === 0
      ? providerProfessionalStepSchema.safeParse({
        professionalTitle: values.professionalTitle,
        accountType: values.accountType,
        bio: values.bio,
        yearsExperience: values.yearsExperience,
        categorySlugs: values.categorySlugs,
      })
      : providerAvailabilityStepSchema.safeParse({
        province: values.province,
        city: values.city,
        area: values.area,
        serviceAreas: values.serviceAreas.split(',').map(area => area.trim()).filter(Boolean),
        maxTravelDistanceKm: values.maxTravelDistanceKm,
        remoteServiceAvailable: values.remoteServiceAvailable,
        workingDays: values.workingDays,
        workingHours: values.workingHours,
        workSchedule: values.workSchedule,
        emergencyAvailable: values.emergencyAvailable,
        pricingModel: values.pricingModel,
        fixedPricePkr: values.fixedPricePkr,
        hourlyRatePkr: values.hourlyRatePkr,
        projectRatePkr: values.projectRatePkr,
      });
    if (!result.success) {
      setError(result.error.issues[0]?.message || 'Complete the required fields before continuing.');
      return false;
    }
    return true;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = providerApplicationSchema.safeParse({
      ...values,
      serviceAreas: values.serviceAreas.split(',').map(area => area.trim()).filter(Boolean),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Review your provider details.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/provider/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message = typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string'
          ? result.error
          : 'Unable to submit your application.';
        setError(message);
        return;
      }
      localStorage.removeItem(draftKey);
      router.replace('/dashboard');
      router.refresh();
    } catch {
      setError('Your application could not reach the server. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const selectedServices = launchCategories.filter(category => values.categorySlugs.includes(category.slug));

  return (
    <main className="container provider-application-page">
      <div className="panel provider-application-panel">
        <div className="eyebrow">Professional onboarding</div>
        <h1 className="provider-application-title">Become a service provider</h1>
        <p className="muted">Complete your professional profile to add provider access to this account. Your customer account stays connected.</p>
        <div className="provider-application-progress">
          <div className="registration-step-labels">
            {steps.map((label, index) => <span className={index === step ? 'is-current' : index < step ? 'is-complete' : ''} key={label}>{label}</span>)}
          </div>
          <div className="provider-application-progress-track" role="progressbar" aria-label="Provider application progress" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1}>
            <span style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
          </div>
        </div>

        <form className="provider-application-form" onSubmit={submit}>
          {step === 0 && (
            <section className="provider-application-step">
              <h2>Professional profile</h2>
              <label className="label" htmlFor="application-title">Professional title *</label>
              <input className="field" id="application-title" maxLength={100} value={values.professionalTitle} onChange={event => update('professionalTitle', event.target.value)} placeholder="e.g. Licensed electrician" required />
              <div className="provider-application-grid">
                <label className="label" htmlFor="application-type">Account type *
                  <select className="field" id="application-type" value={values.accountType} onChange={event => update('accountType', event.target.value as ApplicationValues['accountType'])}>
                    <option value="INDIVIDUAL">Individual</option><option value="CONTRACTOR">Contractor</option><option value="BUSINESS">Business</option>
                  </select>
                </label>
                <label className="label" htmlFor="application-experience">Years of experience *
                  <input className="field" id="application-experience" type="number" min={0} max={60} value={values.yearsExperience} onChange={event => update('yearsExperience', event.target.value)} required />
                </label>
              </div>
              <label className="label" htmlFor="application-bio">Short professional bio
                <textarea className="field" id="application-bio" rows={3} maxLength={1200} value={values.bio} onChange={event => update('bio', event.target.value)} />
              </label>
              <fieldset className="provider-application-categories">
                <legend className="label">Services and skills *</legend>
                <div>
                  {launchCategories.filter(category => category.priority < 3).map(category => (
                    <label className="provider-application-category" key={category.slug}>
                      <input type="checkbox" checked={values.categorySlugs.includes(category.slug)} onChange={() => toggleCategory(category.slug)} />
                      {category.name}
                    </label>
                  ))}
                </div>
              </fieldset>
            </section>
          )}

          {step === 1 && (
            <section className="provider-application-step">
              <h2>Coverage and availability</h2>
              <div className="provider-application-grid">
                <label className="label" htmlFor="application-province">Province *
                  <input className="field" id="application-province" maxLength={100} value={values.province} onChange={event => update('province', event.target.value)} required />
                </label>
                <label className="label" htmlFor="application-city">City *
                  <input className="field" id="application-city" maxLength={100} value={values.city} onChange={event => update('city', event.target.value)} required />
                </label>
                <label className="label" htmlFor="application-area">Area *
                  <input className="field" id="application-area" maxLength={100} value={values.area} onChange={event => update('area', event.target.value)} required />
                </label>
                <label className="label" htmlFor="application-distance">Maximum travel distance (km) *
                  <input className="field" id="application-distance" type="number" min={0} max={1000} value={values.maxTravelDistanceKm} onChange={event => update('maxTravelDistanceKm', event.target.value)} required />
                </label>
              </div>
              <label className="label" htmlFor="application-areas">Service areas * <span className="muted">Separate areas with commas</span>
                <input className="field" id="application-areas" maxLength={2000} value={values.serviceAreas} onChange={event => update('serviceAreas', event.target.value)} placeholder="F-10, G-11, Bahria Town" required />
              </label>
              <div className="provider-application-grid">
                <label className="label" htmlFor="application-hours">Working hours *
                  <input className="field" id="application-hours" maxLength={100} value={values.workingHours} onChange={event => update('workingHours', event.target.value)} placeholder="9:00 AM to 6:00 PM" required />
                </label>
                <label className="label" htmlFor="application-schedule">Work schedule *
                  <select className="field" id="application-schedule" value={values.workSchedule} onChange={event => update('workSchedule', event.target.value as ApplicationValues['workSchedule'])}>
                    <option value="FULL_TIME">Full-time</option><option value="PART_TIME">Part-time</option>
                  </select>
                </label>
                <label className="label" htmlFor="application-pricing">Pricing model *
                  <select className="field" id="application-pricing" value={values.pricingModel} onChange={event => update('pricingModel', event.target.value as ApplicationValues['pricingModel'])}>
                    <option value="NEGOTIABLE">Negotiable</option><option value="FIXED">Fixed price</option><option value="HOURLY">Hourly rate</option><option value="PER_PROJECT">Per project</option>
                  </select>
                </label>
              </div>
              {values.pricingModel !== 'NEGOTIABLE' && (
                <label className="label" htmlFor="application-price">
                  {values.pricingModel === 'FIXED' ? 'Fixed price' : values.pricingModel === 'HOURLY' ? 'Hourly rate' : 'Typical project rate'} (PKR) *
                  <input
                    className="field"
                    id="application-price"
                    type="number"
                    min={1}
                    max={21000000}
                    value={values.pricingModel === 'FIXED' ? values.fixedPricePkr : values.pricingModel === 'HOURLY' ? values.hourlyRatePkr : values.projectRatePkr}
                    onChange={event => update(values.pricingModel === 'FIXED' ? 'fixedPricePkr' : values.pricingModel === 'HOURLY' ? 'hourlyRatePkr' : 'projectRatePkr', event.target.value)}
                    required
                  />
                </label>
              )}
              <fieldset className="provider-application-days">
                <legend className="label">Working days *</legend>
                <div>{weekdays.map(day => <label key={day.value}><input type="checkbox" checked={values.workingDays.includes(day.value)} onChange={() => toggleDay(day.value)} />{day.label}</label>)}</div>
              </fieldset>
              <label className="provider-application-check"><input type="checkbox" checked={values.remoteServiceAvailable} onChange={event => update('remoteServiceAvailable', event.target.checked)} />Remote services available</label>
              <label className="provider-application-check"><input type="checkbox" checked={values.emergencyAvailable} onChange={event => update('emergencyAvailable', event.target.checked)} />Available for emergency jobs</label>
            </section>
          )}

          {step === 2 && (
            <section className="provider-application-step">
              <h2>Review your application</h2>
              <label className="label" htmlFor="application-portfolio">Previous project descriptions
                <textarea className="field" id="application-portfolio" rows={4} maxLength={4000} value={values.portfolioDescription} onChange={event => update('portfolioDescription', event.target.value)} />
              </label>
              <div className="provider-application-review">
                <strong>{values.professionalTitle || 'Your professional profile'}</strong>
                <span>{values.accountType.toLowerCase()} · {values.yearsExperience || '0'} years experience</span>
                <span>{selectedServices.map(service => service.name).join(', ') || 'No services selected'}</span>
                <span>{values.city}{values.area ? `, ${values.area}` : ''} · {values.serviceAreas}</span>
                <span>{values.workingDays.map(day => weekdays.find(item => item.value === day)?.label).join(', ')} · {values.workingHours}</span>
                <span>Verification: submitted for review after applying. Provider access follows the existing marketplace policy.</span>
              </div>
            </section>
          )}

          {error && <div className="provider-application-error" role="alert">{error}</div>}
          <div className="provider-application-actions">
            <button className="btn btn-outline" type="button" onClick={() => { setError(''); setStep(current => Math.max(0, current - 1)); }} disabled={step === 0}>
              <ArrowLeft size={16} /> Back
            </button>
            <span className="muted provider-application-saved">{draftSaved ? 'Progress saved on this device' : ''}</span>
            {step < steps.length - 1
              ? <button className="btn btn-primary" type="button" onClick={() => { setError(''); if (validateStep()) { setStep(current => current + 1); setDraftSaved(false); } }}>Next <ArrowRight size={16} /></button>
              : <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit application'} <Check size={16} /></button>}
          </div>
        </form>
      </div>
    </main>
  );
}
