'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, UserRound, Wrench } from 'lucide-react';
import { PasswordField } from '@/components/password-field';
import { launchCategories } from '@/lib/categories';
import {
  customerRegistrationSchema,
  providerAccountStepSchema,
  providerAvailabilityStepSchema,
  providerProfessionalStepSchema,
  providerRegistrationDraftSchema,
  providerRegistrationSchema,
} from '@/lib/validation';

type RegistrationRole = 'CUSTOMER' | 'PROVIDER';
type Weekday = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

type RegistrationValues = {
  role: RegistrationRole;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  city: string;
  area: string;
  completeAddress: string;
  preferredLanguage: 'en' | 'ur';
  notificationPreferences: { email: boolean; sms: boolean; productUpdates: boolean };
  professionalTitle: string;
  accountType: 'INDIVIDUAL' | 'CONTRACTOR' | 'BUSINESS';
  bio: string;
  yearsExperience: string;
  categorySlugs: string[];
  province: string;
  serviceAreas: string[];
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

const initialValues: RegistrationValues = {
  role: 'CUSTOMER',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  city: '',
  area: '',
  completeAddress: '',
  preferredLanguage: 'en',
  notificationPreferences: { email: true, sms: false, productUpdates: false },
  professionalTitle: '',
  accountType: 'INDIVIDUAL',
  bio: '',
  yearsExperience: '',
  categorySlugs: [],
  province: '',
  serviceAreas: [],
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

const registrationDraftKey = 'kaarigar-provider-registration-draft';
const registrationSteps = ['Account', 'Skills', 'Availability', 'Review'];
const weekdays: { value: Weekday; label: string }[] = [
  { value: 'MONDAY', label: 'Mon' },
  { value: 'TUESDAY', label: 'Tue' },
  { value: 'WEDNESDAY', label: 'Wed' },
  { value: 'THURSDAY', label: 'Thu' },
  { value: 'FRIDAY', label: 'Fri' },
  { value: 'SATURDAY', label: 'Sat' },
  { value: 'SUNDAY', label: 'Sun' },
];

function responseError(value: unknown) {
  if (typeof value === 'object' && value !== null && 'error' in value && typeof value.error === 'string') {
    return value.error;
  }
  return undefined;
}

function fieldStyle() {
  return { display: 'grid', gap: 7 };
}

export function RegistrationForm() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<RegistrationRole | null>(null);
  const [values, setValues] = useState(initialValues);
  const [step, setStep] = useState(0);
  const [profilePicture, setProfilePicture] = useState<File | null>(null);
  const [portfolioImages, setPortfolioImages] = useState<File[]>([]);
  const [qualificationFiles, setQualificationFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [draftSaved, setDraftSaved] = useState(false);

  useEffect(() => {
    if (selectedRole !== 'PROVIDER') return;
    const timeout = window.setTimeout(() => {
      try {
        const savedValues = providerRegistrationDraftSchema.parse(values);
        localStorage.setItem(registrationDraftKey, JSON.stringify({ values: savedValues, step }));
        setDraftSaved(true);
      } catch {
        setDraftSaved(false);
        setError('Your provider details could not be saved in this browser.');
      }
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [selectedRole, step, values]);

  function chooseRole(role: RegistrationRole) {
    setError('');
    setSelectedRole(role);
    setValues({ ...initialValues, role });
    setStep(0);
    setProfilePicture(null);
    setPortfolioImages([]);
    setQualificationFiles([]);
    if (role !== 'PROVIDER') return;

    try {
      const saved = localStorage.getItem(registrationDraftKey);
      if (!saved) return;
      const parsed: unknown = JSON.parse(saved);
      if (typeof parsed !== 'object' || parsed === null || !('values' in parsed)) return;
      const restored = providerRegistrationDraftSchema.safeParse(parsed.values);
      if (restored.success) {
        setValues(current => ({
          ...current,
          ...restored.data,
          role: 'PROVIDER',
          password: '',
          confirmPassword: '',
        }));
      }
      if ('step' in parsed && typeof parsed.step === 'number' && Number.isInteger(parsed.step)) {
        setStep(Math.min(Math.max(parsed.step, 0), registrationSteps.length - 1));
      }
    } catch {
      setError('The saved registration draft could not be restored.');
    }
  }

  function updateText(
    field: Exclude<keyof RegistrationValues, 'notificationPreferences' | 'role' | 'remoteServiceAvailable' | 'emergencyAvailable' | 'workingDays' | 'categorySlugs' | 'serviceAreas'>,
    value: string,
  ) {
    setValues(current => ({ ...current, [field]: value }));
  }

  function saveProviderDraft() {
    if (selectedRole !== 'PROVIDER') return;
    try {
      const savedValues = providerRegistrationDraftSchema.parse(values);
      localStorage.setItem(registrationDraftKey, JSON.stringify({ values: savedValues, step }));
      setDraftSaved(true);
    } catch {
      setDraftSaved(false);
      setError('Your provider details could not be saved in this browser.');
    }
  }

  function appendFiles(form: FormData) {
    if (profilePicture) form.append('profilePicture', profilePicture);
    portfolioImages.forEach(file => form.append('portfolioImages', file));
    qualificationFiles.forEach(file => form.append('qualificationFiles', file));
  }

  async function createAccount(data: object) {
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      form.append('registration', JSON.stringify(data));
      appendFiles(form);
      const response = await fetch('/api/auth/register', { method: 'POST', body: form });
      const result: unknown = await response.json();
      if (!response.ok) {
        setError(responseError(result) || 'Registration failed. Please review your details and try again.');
        return;
      }
      localStorage.removeItem(registrationDraftKey);
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Registration could not reach the server. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function submitCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = customerRegistrationSchema.safeParse({
      role: 'CUSTOMER',
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email,
      phone: values.phone,
      password: values.password,
      confirmPassword: values.confirmPassword,
      city: values.city,
      area: values.area,
      completeAddress: values.completeAddress,
      preferredLanguage: values.preferredLanguage,
      notificationPreferences: values.notificationPreferences,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please review your registration details.');
      return;
    }
    await createAccount(parsed.data);
  }

  function validateProviderStep() {
    const accountDetails = {
      role: 'PROVIDER',
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email,
      phone: values.phone,
      password: values.password,
      confirmPassword: values.confirmPassword,
    };
    const professionalDetails = {
      professionalTitle: values.professionalTitle,
      accountType: values.accountType,
      bio: values.bio,
      yearsExperience: values.yearsExperience,
      categorySlugs: values.categorySlugs,
    };
    const availabilityDetails = {
      province: values.province,
      city: values.city,
      area: values.area,
      serviceAreas: values.serviceAreas,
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
    };
    const result = step === 0
      ? providerAccountStepSchema.safeParse(accountDetails)
      : step === 1
        ? providerProfessionalStepSchema.safeParse(professionalDetails)
        : providerAvailabilityStepSchema.safeParse(availabilityDetails);
    if (!result.success) {
      setError(result.error.issues[0]?.message || 'Please complete the required fields in this step.');
      return false;
    }
    return true;
  }

  function nextStep() {
    setError('');
    if (!validateProviderStep()) return;
    setStep(current => Math.min(current + 1, registrationSteps.length - 1));
    setDraftSaved(false);
  }

  async function submitProvider(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = providerRegistrationSchema.safeParse({ ...values, role: 'PROVIDER' });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please review your provider profile.');
      return;
    }
    await createAccount(parsed.data);
  }

  function toggleCategory(slug: string) {
    setValues(current => ({
      ...current,
      categorySlugs: current.categorySlugs.includes(slug)
        ? current.categorySlugs.filter(value => value !== slug)
        : [...current.categorySlugs, slug],
    }));
  }

  function toggleWorkingDay(day: Weekday) {
    setValues(current => ({
      ...current,
      workingDays: current.workingDays.includes(day)
        ? current.workingDays.filter(value => value !== day)
        : [...current.workingDays, day],
    }));
  }

  function handlePortfolioFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length > 8) {
      setError('Choose up to 8 portfolio images.');
      event.target.value = '';
      return;
    }
    setPortfolioImages(files);
    setError('');
  }

  function handleQualificationFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length > 5) {
      setError('Choose up to 5 certificates.');
      event.target.value = '';
      return;
    }
    setQualificationFiles(files);
    setError('');
  }

  const selectedServices = launchCategories.filter(category => values.categorySlugs.includes(category.slug));

  return (
    <main className="container" style={{ maxWidth: 820, padding: '56px 0 76px' }}>
      <div className="panel" style={{ padding: 'clamp(22px, 5vw, 38px)' }}>
        <div className="eyebrow">Get started</div>
        <h1 style={{ color: 'var(--navy)', fontSize: 'clamp(30px, 5vw, 40px)', margin: '10px 0' }}>Join KAARIGAR</h1>
        {!selectedRole ? (
          <>
            <p className="muted" style={{ lineHeight: 1.65 }}>Choose the account that best describes how you&apos;ll use KAARIGAR.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 16, marginTop: 26 }}>
              <button type="button" onClick={() => chooseRole('CUSTOMER')} style={{ textAlign: 'left', padding: 22, border: '1px solid var(--line)', borderRadius: 14, background: '#fff', cursor: 'pointer' }}>
                <span style={{ display: 'grid', placeItems: 'center', width: 46, height: 46, borderRadius: 12, color: 'var(--maroon)', background: '#f5e4e3' }}><UserRound size={23} /></span>
                <strong style={{ display: 'block', marginTop: 16, color: 'var(--navy)', fontSize: 19 }}>Customer</strong>
                <span className="muted" style={{ display: 'block', marginTop: 8, lineHeight: 1.6 }}>Find trusted professionals for your home, business, and everyday needs.</span>
                <span className="underlined-link">Create a customer account <ArrowRight size={15} /></span>
              </button>
              <button type="button" onClick={() => chooseRole('PROVIDER')} style={{ textAlign: 'left', padding: 22, border: '1px solid var(--line)', borderRadius: 14, background: '#fff', cursor: 'pointer' }}>
                <span style={{ display: 'grid', placeItems: 'center', width: 46, height: 46, borderRadius: 12, color: 'var(--maroon)', background: '#f5e4e3' }}><Wrench size={23} /></span>
                <strong style={{ display: 'block', marginTop: 16, color: 'var(--navy)', fontSize: 19 }}>Job provider / professional</strong>
                <span className="muted" style={{ display: 'block', marginTop: 8, lineHeight: 1.6 }}>Showcase your skills, find jobs, and grow your professional business.</span>
                <span className="underlined-link">Create a provider account <ArrowRight size={15} /></span>
              </button>
            </div>
          </>
        ) : selectedRole === 'CUSTOMER' ? (
          <form onSubmit={submitCustomer} style={{ display: 'grid', gap: 18, marginTop: 22 }}>
            <p className="muted" style={{ margin: 0 }}>Create a customer account to find and hire trusted local professionals.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14 }}>
              <div style={fieldStyle()}><label className="label" htmlFor="customer-first-name">First name *</label><input className="field" id="customer-first-name" autoComplete="given-name" maxLength={60} value={values.firstName} onChange={event => updateText('firstName', event.target.value)} required /></div>
              <div style={fieldStyle()}><label className="label" htmlFor="customer-last-name">Last name *</label><input className="field" id="customer-last-name" autoComplete="family-name" maxLength={60} value={values.lastName} onChange={event => updateText('lastName', event.target.value)} required /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14 }}>
              <div style={fieldStyle()}><label className="label" htmlFor="customer-email">Email address *</label><input className="field" id="customer-email" type="email" autoComplete="email" maxLength={254} value={values.email} onChange={event => updateText('email', event.target.value)} required /></div>
              <div style={fieldStyle()}><label className="label" htmlFor="customer-phone">Phone number *</label><input className="field" id="customer-phone" type="tel" autoComplete="tel" maxLength={20} placeholder="+92 300 1234567" value={values.phone} onChange={event => updateText('phone', event.target.value)} required /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14 }}>
              <PasswordField id="customer-password" label="Password *" value={values.password} onChange={value => updateText('password', value)} autoComplete="new-password" minLength={10} maxLength={128} required helpText="Use at least 10 characters." />
              <PasswordField id="customer-confirm-password" label="Confirm password *" value={values.confirmPassword} onChange={value => updateText('confirmPassword', value)} autoComplete="new-password" minLength={10} maxLength={128} required />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14 }}>
              <div style={fieldStyle()}><label className="label" htmlFor="customer-city">City *</label><input className="field" id="customer-city" autoComplete="address-level2" maxLength={100} value={values.city} onChange={event => updateText('city', event.target.value)} required /></div>
              <div style={fieldStyle()}><label className="label" htmlFor="customer-area">Area / locality *</label><input className="field" id="customer-area" autoComplete="address-level3" maxLength={100} value={values.area} onChange={event => updateText('area', event.target.value)} required /></div>
            </div>
            <details className="panel" style={{ padding: 16, background: 'var(--cloud)' }}>
              <summary style={{ cursor: 'pointer', color: 'var(--navy)', fontWeight: 700 }}>Optional profile and preferences</summary>
              <div style={{ display: 'grid', gap: 15, marginTop: 16 }}>
                <div style={fieldStyle()}><label className="label" htmlFor="customer-address">Complete address</label><textarea className="field" id="customer-address" autoComplete="street-address" rows={2} maxLength={300} value={values.completeAddress} onChange={event => updateText('completeAddress', event.target.value)} /></div>
                <div style={fieldStyle()}><label className="label" htmlFor="customer-language">Preferred language</label><select className="field" id="customer-language" value={values.preferredLanguage} onChange={event => setValues(current => ({ ...current, preferredLanguage: event.target.value === 'ur' ? 'ur' : 'en' }))}><option value="en">English</option><option value="ur">Urdu</option></select></div>
                <div style={fieldStyle()}><label className="label" htmlFor="customer-picture">Profile picture</label><input className="field" id="customer-picture" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setProfilePicture(event.target.files?.[0] ?? null)} /><small className="muted">JPEG, PNG or WebP; up to 5 MB.</small></div>
                <div style={{ display: 'grid', gap: 9 }}>
                  <span className="label">Notification preferences</span>
                  {([
                    ['email', 'Email updates'],
                    ['sms', 'SMS updates'],
                    ['productUpdates', 'Product news and tips'],
                  ] as const).map(([key, label]) => (
                    <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 14 }}>
                      <input type="checkbox" checked={values.notificationPreferences[key]} onChange={event => setValues(current => ({ ...current, notificationPreferences: { ...current.notificationPreferences, [key]: event.target.checked } }))} />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            </details>
            {error && <div role="alert" style={{ background: '#FEF3F2', color: '#B42318', padding: 12, borderRadius: 10 }}>{error}</div>}
            <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create customer account'} <ArrowRight size={17} /></button>
            <button className="text-link" type="button" onClick={() => { setSelectedRole(null); setError(''); }}>Choose a different account</button>
          </form>
        ) : (
          <form onSubmit={submitProvider} style={{ display: 'grid', gap: 20, marginTop: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
              <div><strong style={{ color: 'var(--navy)' }}>Provider registration</strong><p className="muted" style={{ margin: '5px 0 0' }}>Your details are saved in this browser as you go. Passwords and selected files are never saved in the draft.</p></div>
              <span className="badge">Step {step + 1} of {registrationSteps.length}</span>
            </div>
            <div role="progressbar" aria-label="Provider registration progress" aria-valuemin={1} aria-valuemax={registrationSteps.length} aria-valuenow={step + 1} style={{ height: 7, borderRadius: 99, background: 'var(--line)', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${((step + 1) / registrationSteps.length) * 100}%`, background: 'var(--maroon)', transition: 'width .2s ease' }} />
            </div>
            <div className="registration-step-labels">
              {registrationSteps.map((label, index) => <span key={label} style={{ color: index <= step ? 'var(--maroon)' : 'var(--slate)', fontWeight: index === step ? 800 : 500 }}>{label}</span>)}
            </div>

            {step === 0 && (
              <div style={{ display: 'grid', gap: 16 }}>
                <h2 style={{ color: 'var(--navy)', fontSize: 23, margin: 0 }}>Your account details</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14 }}>
                  <div style={fieldStyle()}><label className="label" htmlFor="provider-first-name">First name *</label><input className="field" id="provider-first-name" autoComplete="given-name" maxLength={60} value={values.firstName} onChange={event => updateText('firstName', event.target.value)} required /></div>
                  <div style={fieldStyle()}><label className="label" htmlFor="provider-last-name">Last name *</label><input className="field" id="provider-last-name" autoComplete="family-name" maxLength={60} value={values.lastName} onChange={event => updateText('lastName', event.target.value)} required /></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14 }}>
                  <div style={fieldStyle()}><label className="label" htmlFor="provider-email">Email address *</label><input className="field" id="provider-email" type="email" autoComplete="email" maxLength={254} value={values.email} onChange={event => updateText('email', event.target.value)} required /></div>
                  <div style={fieldStyle()}><label className="label" htmlFor="provider-phone">Phone number *</label><input className="field" id="provider-phone" type="tel" autoComplete="tel" maxLength={20} placeholder="+92 300 1234567" value={values.phone} onChange={event => updateText('phone', event.target.value)} required /></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14 }}>
                  <PasswordField id="provider-password" label="Password *" value={values.password} onChange={value => updateText('password', value)} autoComplete="new-password" minLength={10} maxLength={128} required helpText="Use at least 10 characters." />
                  <PasswordField id="provider-confirm-password" label="Confirm password *" value={values.confirmPassword} onChange={value => updateText('confirmPassword', value)} autoComplete="new-password" minLength={10} maxLength={128} required />
                </div>
                <div style={fieldStyle()}><label className="label" htmlFor="provider-picture">Profile picture (optional)</label><input className="field" id="provider-picture" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setProfilePicture(event.target.files?.[0] ?? null)} /><small className="muted">JPEG, PNG or WebP; up to 5 MB.</small></div>
              </div>
            )}

            {step === 1 && (
              <div style={{ display: 'grid', gap: 16 }}>
                <h2 style={{ color: 'var(--navy)', fontSize: 23, margin: 0 }}>Your professional profile</h2>
                <div style={fieldStyle()}><label className="label" htmlFor="professional-title">Professional title *</label><input className="field" id="professional-title" maxLength={100} placeholder="e.g. Licensed electrician" value={values.professionalTitle} onChange={event => updateText('professionalTitle', event.target.value)} required /></div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14 }}>
                  <div style={fieldStyle()}><label className="label" htmlFor="provider-account-type">Account type *</label><select className="field" id="provider-account-type" value={values.accountType} onChange={event => setValues(current => ({ ...current, accountType: event.target.value === 'CONTRACTOR' ? 'CONTRACTOR' : event.target.value === 'BUSINESS' ? 'BUSINESS' : 'INDIVIDUAL' }))}><option value="INDIVIDUAL">Individual</option><option value="CONTRACTOR">Contractor</option><option value="BUSINESS">Business</option></select></div>
                  <div style={fieldStyle()}><label className="label" htmlFor="provider-experience">Years of experience *</label><input className="field" id="provider-experience" type="number" min={0} max={60} value={values.yearsExperience} onChange={event => updateText('yearsExperience', event.target.value)} required /></div>
                </div>
                <div style={fieldStyle()}><label className="label" htmlFor="provider-bio">Short professional bio</label><textarea className="field" id="provider-bio" rows={3} maxLength={1200} value={values.bio} onChange={event => updateText('bio', event.target.value)} placeholder="Describe your experience, approach, and the work you do best." /></div>
                <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend className="label">Skills and services * <span className="muted" style={{ fontWeight: 400 }}>Select all that apply</span></legend>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 9, marginTop: 10 }}>
                    {launchCategories.filter(category => category.priority < 3).map(category => (
                      <label key={category.slug} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: 11, border: '1px solid var(--line)', borderRadius: 8, fontSize: 13 }}>
                        <input type="checkbox" checked={values.categorySlugs.includes(category.slug)} onChange={() => toggleCategory(category.slug)} />
                        {category.name}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
            )}

            {step === 2 && (
              <div style={{ display: 'grid', gap: 16 }}>
                <h2 style={{ color: 'var(--navy)', fontSize: 23, margin: 0 }}>Coverage, availability and pricing</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 14 }}>
                  <div style={fieldStyle()}><label className="label" htmlFor="provider-province">Province *</label><input className="field" id="provider-province" maxLength={100} value={values.province} onChange={event => updateText('province', event.target.value)} required /></div>
                  <div style={fieldStyle()}><label className="label" htmlFor="provider-city">City *</label><input className="field" id="provider-city" maxLength={100} value={values.city} onChange={event => updateText('city', event.target.value)} required /></div>
                  <div style={fieldStyle()}><label className="label" htmlFor="provider-area">Area *</label><input className="field" id="provider-area" maxLength={100} value={values.area} onChange={event => updateText('area', event.target.value)} required /></div>
                </div>
                <div style={fieldStyle()}><label className="label" htmlFor="provider-service-areas">Service areas * <span className="muted" style={{ fontWeight: 400 }}>Separate multiple areas with commas</span></label><input className="field" id="provider-service-areas" maxLength={2000} value={values.serviceAreas.join(', ')} onChange={event => setValues(current => ({ ...current, serviceAreas: event.target.value.split(',').map(area => area.trim()).filter(Boolean) }))} placeholder="e.g. F-10, G-11, Bahria Town" required /></div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14 }}>
                  <div style={fieldStyle()}><label className="label" htmlFor="provider-travel">Maximum travel distance (km) *</label><input className="field" id="provider-travel" type="number" min={0} max={1000} value={values.maxTravelDistanceKm} onChange={event => updateText('maxTravelDistanceKm', event.target.value)} required /></div>
                  <div style={fieldStyle()}><label className="label" htmlFor="provider-hours">Working hours *</label><input className="field" id="provider-hours" maxLength={100} value={values.workingHours} onChange={event => updateText('workingHours', event.target.value)} placeholder="e.g. 9:00 AM – 6:00 PM" required /></div>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 9 }}><input type="checkbox" checked={values.remoteServiceAvailable} onChange={event => setValues(current => ({ ...current, remoteServiceAvailable: event.target.checked }))} />I can provide some services remotely</label>
                <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend className="label">Working days *</legend>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 8 }}>
                    {weekdays.map(day => <label key={day.value} style={{ display: 'flex', alignItems: 'center', gap: 7, border: '1px solid var(--line)', borderRadius: 8, padding: '8px 10px', fontSize: 13 }}><input type="checkbox" checked={values.workingDays.includes(day.value)} onChange={() => toggleWorkingDay(day.value)} />{day.label}</label>)}
                  </div>
                </fieldset>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14 }}>
                  <div style={fieldStyle()}><label className="label" htmlFor="provider-schedule">Work schedule *</label><select className="field" id="provider-schedule" value={values.workSchedule} onChange={event => setValues(current => ({ ...current, workSchedule: event.target.value === 'PART_TIME' ? 'PART_TIME' : 'FULL_TIME' }))}><option value="FULL_TIME">Full-time</option><option value="PART_TIME">Part-time</option></select></div>
                  <div style={fieldStyle()}><label className="label" htmlFor="provider-pricing">Pricing model *</label><select className="field" id="provider-pricing" value={values.pricingModel} onChange={event => setValues(current => ({ ...current, pricingModel: event.target.value === 'FIXED' || event.target.value === 'HOURLY' || event.target.value === 'PER_PROJECT' ? event.target.value : 'NEGOTIABLE' }))}><option value="NEGOTIABLE">Negotiable</option><option value="FIXED">Fixed price</option><option value="HOURLY">Hourly rate</option><option value="PER_PROJECT">Per project</option></select></div>
                </div>
                {values.pricingModel !== 'NEGOTIABLE' && <div style={fieldStyle()}><label className="label" htmlFor="provider-price">{values.pricingModel === 'FIXED' ? 'Fixed price' : values.pricingModel === 'HOURLY' ? 'Hourly rate' : 'Typical project rate'} (PKR) *</label><input className="field" id="provider-price" type="number" min={1} max={21000000} value={values.pricingModel === 'FIXED' ? values.fixedPricePkr : values.pricingModel === 'HOURLY' ? values.hourlyRatePkr : values.projectRatePkr} onChange={event => {
                  const key = values.pricingModel === 'FIXED' ? 'fixedPricePkr' : values.pricingModel === 'HOURLY' ? 'hourlyRatePkr' : 'projectRatePkr';
                  updateText(key, event.target.value);
                }} required /></div>}
                <label style={{ display: 'flex', alignItems: 'center', gap: 9 }}><input type="checkbox" checked={values.emergencyAvailable} onChange={event => setValues(current => ({ ...current, emergencyAvailable: event.target.checked }))} />Available for emergency jobs</label>
              </div>
            )}

            {step === 3 && (
              <div style={{ display: 'grid', gap: 17 }}>
                <h2 style={{ color: 'var(--navy)', fontSize: 23, margin: 0 }}>Portfolio and final review</h2>
                <div style={fieldStyle()}><label className="label" htmlFor="portfolio-description">Previous project descriptions</label><textarea className="field" id="portfolio-description" rows={4} maxLength={4000} value={values.portfolioDescription} onChange={event => updateText('portfolioDescription', event.target.value)} placeholder="Briefly describe relevant work you have completed." /></div>
                <div style={fieldStyle()}><label className="label" htmlFor="portfolio-images">Portfolio images</label><input className="field" id="portfolio-images" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handlePortfolioFiles} /><small className="muted">Up to 8 JPEG, PNG or WebP images, 8 MB each. {portfolioImages.length ? `${portfolioImages.length} selected.` : 'Optional.'}</small></div>
                <div style={fieldStyle()}><label className="label" htmlFor="qualification-files">Qualifications and certificates</label><input className="field" id="qualification-files" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" multiple onChange={handleQualificationFiles} /><small className="muted">Up to 5 PDF or image files, 10 MB each. These remain private to your account. {qualificationFiles.length ? `${qualificationFiles.length} selected.` : 'Optional.'}</small></div>
                <div className="panel" style={{ display: 'grid', gap: 8, background: 'var(--cloud)' }}>
                  <strong style={{ color: 'var(--navy)' }}>{values.firstName} {values.lastName} · {values.professionalTitle}</strong>
                  <span className="muted">{values.accountType.toLowerCase()} · {values.yearsExperience || '0'} years experience</span>
                  <span className="muted">{selectedServices.map(service => service.name).join(', ') || 'No services selected'}</span>
                  <span className="muted">{values.city}{values.area ? `, ${values.area}` : ''} · {values.serviceAreas.join(', ')}</span>
                  <span className="muted">{values.workingDays.map(day => weekdays.find(item => item.value === day)?.label).join(', ')} · {values.workingHours}</span>
                  <span className="muted">Pricing: {values.pricingModel === 'NEGOTIABLE' ? 'Negotiable' : values.pricingModel === 'FIXED' ? `Fixed · PKR ${values.fixedPricePkr}` : values.pricingModel === 'HOURLY' ? `Hourly · PKR ${values.hourlyRatePkr}` : `Per project · PKR ${values.projectRatePkr}`}</span>
                  <span className="muted">Verification status: Not submitted. Documents do not imply verification until reviewed.</span>
                </div>
              </div>
            )}

            {error && <div role="alert" style={{ background: '#FEF3F2', color: '#B42318', padding: 12, borderRadius: 10 }}>{error}</div>}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', borderTop: '1px solid var(--line)', paddingTop: 18 }}>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="btn btn-outline" type="button" onClick={() => {
                  if (step === 0) setSelectedRole(null);
                  else setStep(current => Math.max(0, current - 1));
                  setError('');
                }}><ArrowLeft size={16} /> Back</button>
                <button className="btn btn-outline" type="button" onClick={saveProviderDraft}>Save progress</button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {draftSaved && <span className="muted" style={{ fontSize: 12 }}><Check size={14} /> Saved on this device</span>}
                {step < registrationSteps.length - 1
                  ? <button className="btn btn-primary" type="button" onClick={nextStep}>Next <ArrowRight size={16} /></button>
                  : <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Review and create account'} <Check size={16} /></button>}
              </div>
            </div>
          </form>
        )}
        {selectedRole && <p className="muted" style={{ fontSize: 14, marginBottom: 0 }}>Already registered? <Link href="/login" style={{ color: 'var(--teal)', fontWeight: 700 }}>Log in</Link></p>}
        {!selectedRole && <p className="muted" style={{ fontSize: 14, marginBottom: 0, marginTop: 24 }}>Already registered? <Link href="/login" style={{ color: 'var(--teal)', fontWeight: 700 }}>Log in</Link></p>}
      </div>
    </main>
  );
}
