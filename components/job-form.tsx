'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type Subcategory = { id: string; name: string };
type Category = { id: string; slug: string; name: string; subcategories: Subcategory[] };
type JobFormValues = {
  categorySlug: string;
  subcategoryId: string;
  title: string;
  description: string;
  requiredSkills: string;
  additionalRequirements: string;
  preferredCompletionDate: string;
  city: string;
  area: string;
  urgency: string;
  jobType: string;
  workerCount: string;
  budgetMinPkr: string;
  budgetMaxPkr: string;
  materialsResponsibility: string;
  toolsResponsibility: string;
};

const emptyValues = (categorySlug: string): JobFormValues => ({
  categorySlug,
  subcategoryId: '',
  title: '',
  description: '',
  requiredSkills: '',
  additionalRequirements: '',
  preferredCompletionDate: '',
  city: 'Islamabad',
  area: '',
  urgency: 'FLEXIBLE',
  jobType: 'SINGLE_PROVIDER',
  workerCount: '1',
  budgetMinPkr: '',
  budgetMaxPkr: '',
  materialsResponsibility: 'TO_AGREE',
  toolsResponsibility: 'TO_AGREE',
});

export function JobForm({
  categories,
  draftId,
  initialValues,
  existingPhotoCount = 0,
}: {
  categories: Category[];
  draftId?: string;
  initialValues?: Partial<JobFormValues>;
  existingPhotoCount?: number;
}) {
  const router = useRouter();
  const [values, setValues] = useState<JobFormValues>({
    ...emptyValues(categories[0]?.slug ?? ''),
    ...initialValues,
  });
  const [savedDraftId, setSavedDraftId] = useState(draftId ?? '');
  const [step, setStep] = useState<'edit' | 'review'>('edit');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoCount, setPhotoCount] = useState(existingPhotoCount);
  const selectedCategory = categories.find(category => category.slug === values.categorySlug);

  function update(event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value } = event.target;
    setValues(current => ({
      ...current,
      [name]: value,
      ...(name === 'categorySlug' ? { subcategoryId: '' } : {}),
      ...(name === 'jobType' && value === 'SINGLE_PROVIDER' ? { workerCount: '1' } : {}),
    }));
  }

  function payload() {
    return {
      ...values,
      requiredSkills: values.requiredSkills.split(',').map(skill => skill.trim()).filter(Boolean),
      preferredCompletionDate: values.preferredCompletionDate,
      budgetMinPkr: values.budgetMinPkr,
      budgetMaxPkr: values.budgetMaxPkr,
      workerCount: values.workerCount || undefined,
    };
  }

  async function uploadSelectedPhotos(jobId: string) {
    if (!photos.length) return;
    const formData = new FormData();
    photos.forEach(photo => formData.append('photos', photo));
    const response = await fetch(`/api/jobs/${jobId}/attachments`, { method: 'POST', body: formData });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Unable to upload job photos.');
    setPhotoCount(current => current + result.uploaded);
    setPhotos([]);
  }

  async function saveDraft() {
    const response = await fetch(savedDraftId ? `/api/jobs/${savedDraftId}` : '/api/jobs', {
      method: savedDraftId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(savedDraftId ? payload() : { ...payload(), intent: 'draft' }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Unable to save this draft.');
    const id = result.job.id as string;
    setSavedDraftId(id);
    await uploadSelectedPhotos(id);
    return id;
  }

  async function handleSaveDraft() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await saveDraft();
      setNotice('Draft saved. You can return to it from your dashboard.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save this draft.');
    } finally {
      setBusy(false);
    }
  }

  async function reviewJob(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await saveDraft();
      setStep('review');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save this draft.');
    } finally {
      setBusy(false);
    }
  }

  async function publishJob() {
    setBusy(true);
    setError('');
    try {
      const id = await saveDraft();
      const response = await fetch(`/api/jobs/${id}/publish`, { method: 'POST' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to publish this job.');
      router.push(`/jobs/${id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to publish this job.');
      setBusy(false);
    }
  }

  const skills = values.requiredSkills.split(',').map(skill => skill.trim()).filter(Boolean);

  return (
    <div className="panel job-form-panel">
      {step === 'edit' ? (
        <form onSubmit={event => void reviewJob(event)}>
          <div className="job-form-grid">
            <div>
              <label className="label" htmlFor="categorySlug">Service category *</label>
              <select className="field" id="categorySlug" name="categorySlug" value={values.categorySlug} onChange={update} required>
                {categories.map(category => <option value={category.slug} key={category.id}>{category.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="subcategoryId">Subcategory</label>
              <select className="field" id="subcategoryId" name="subcategoryId" value={values.subcategoryId} onChange={update}>
                <option value="">Choose if applicable</option>
                {selectedCategory?.subcategories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </div>
            <div className="job-form-wide">
              <label className="label" htmlFor="title">Job title *</label>
              <input className="field" id="title" name="title" value={values.title} onChange={update} minLength={5} maxLength={120} placeholder="e.g. Repair leaking kitchen sink" required />
            </div>
            <div className="job-form-wide">
              <label className="label" htmlFor="description">Describe the work *</label>
              <textarea className="field" id="description" name="description" value={values.description} onChange={update} minLength={15} maxLength={3000} rows={5} placeholder="Describe what needs fixing or building, including useful measurements and conditions." required />
              <small className="muted">Do not include passwords or sensitive personal information.</small>
            </div>
            <div className="job-form-wide">
              <label className="label" htmlFor="requiredSkills">Required skills</label>
              <input className="field" id="requiredSkills" name="requiredSkills" value={values.requiredSkills} onChange={update} maxLength={600} placeholder="Separate skills with commas, e.g. leak detection, pipe fitting" />
              <small className="muted">Add up to 15 specific skills to help providers find relevant work.</small>
            </div>
            <div className="job-form-wide">
              <label className="label" htmlFor="additionalRequirements">Additional requirements</label>
              <textarea className="field" id="additionalRequirements" name="additionalRequirements" value={values.additionalRequirements} onChange={update} maxLength={1500} rows={3} placeholder="Access instructions, materials, tools, or other relevant requirements." />
            </div>
            <div className="job-form-wide">
              <label className="label" htmlFor="job-photos">Photos (optional)</label>
              <input
                className="field"
                id="job-photos"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={event => {
                  const selected = Array.from(event.target.files ?? []);
                  if (photoCount + selected.length > 5) {
                    setError('A job can have up to 5 photos.');
                    event.target.value = '';
                    return;
                  }
                  setError('');
                  setPhotos(selected);
                }}
              />
              <small className="muted">{photoCount} uploaded · {photos.length} waiting to upload. JPG, PNG or WebP; maximum 5 photos total.</small>
            </div>
            <div>
              <label className="label" htmlFor="city">City *</label>
              <select className="field" id="city" name="city" value={values.city} onChange={update}><option>Islamabad</option><option>Rawalpindi</option></select>
            </div>
            <div>
              <label className="label" htmlFor="area">Area / sector *</label>
              <input className="field" id="area" name="area" value={values.area} onChange={update} minLength={2} maxLength={100} placeholder="e.g. G-11, Bahria Phase 4" required />
            </div>
            <div>
              <label className="label" htmlFor="urgency">Timing *</label>
              <select className="field" id="urgency" name="urgency" value={values.urgency} onChange={update}>
                <option value="FLEXIBLE">Flexible</option><option value="SCHEDULED">Schedule in advance</option><option value="URGENT">Urgent</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="preferredCompletionDate">Preferred completion date</label>
              <input className="field" id="preferredCompletionDate" name="preferredCompletionDate" type="date" value={values.preferredCompletionDate} onChange={update} />
            </div>
            <div>
              <label className="label" htmlFor="jobType">Job type</label>
              <select className="field" id="jobType" name="jobType" value={values.jobType} onChange={update}>
                <option value="SINGLE_PROVIDER">One professional</option><option value="MULTI_WORKER">Multiple workers / team</option>
              </select>
            </div>
            {values.jobType === 'MULTI_WORKER' && <div>
              <label className="label" htmlFor="workerCount">Number of workers</label>
              <input className="field" id="workerCount" name="workerCount" type="number" min="1" max="100" value={values.workerCount} onChange={update} required />
            </div>}
            <div>
              <label className="label" htmlFor="budgetMinPkr">Minimum budget (PKR)</label>
              <input className="field" id="budgetMinPkr" name="budgetMinPkr" type="number" min="0" max="21474836" value={values.budgetMinPkr} onChange={update} />
            </div>
            <div>
              <label className="label" htmlFor="budgetMaxPkr">Maximum budget (PKR)</label>
              <input className="field" id="budgetMaxPkr" name="budgetMaxPkr" type="number" min="0" max="21474836" value={values.budgetMaxPkr} onChange={update} />
            </div>
            <div>
              <label className="label" htmlFor="materialsResponsibility">Materials supplied by</label>
              <select className="field" id="materialsResponsibility" name="materialsResponsibility" value={values.materialsResponsibility} onChange={update}>
                <option value="TO_AGREE">To be agreed</option><option value="CUSTOMER">Customer</option><option value="PROVIDER">Provider</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="toolsResponsibility">Tools supplied by</label>
              <select className="field" id="toolsResponsibility" name="toolsResponsibility" value={values.toolsResponsibility} onChange={update}>
                <option value="TO_AGREE">To be agreed</option><option value="CUSTOMER">Customer</option><option value="PROVIDER">Provider</option>
              </select>
            </div>
          </div>
          {error && <p className="job-form-error" role="alert">{error}</p>}
          {notice && <p className="job-form-notice" role="status">{notice}</p>}
          <div className="job-form-actions">
            <span className="muted">Your exact street address is never shown on the public job feed.</span>
            <div className="job-form-buttons">
              <button className="btn btn-outline" type="button" onClick={() => void handleSaveDraft()} disabled={busy}>{busy ? 'Saving…' : 'Save draft'}</button>
              <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Review before publishing'}</button>
            </div>
          </div>
        </form>
      ) : (
        <section aria-labelledby="job-review-title">
          <div className="eyebrow">Review your request</div>
          <h2 id="job-review-title">{values.title}</h2>
          <p className="muted">{selectedCategory?.name}{values.subcategoryId ? ` · ${selectedCategory?.subcategories.find(item => item.id === values.subcategoryId)?.name ?? ''}` : ''} · {values.area}, {values.city}</p>
          <div className="job-review-section"><strong>Work description</strong><p>{values.description}</p></div>
          <div className="job-review-section"><strong>Required skills</strong><p>{skills.length ? skills.join(', ') : 'None specified'}</p></div>
          {values.additionalRequirements && <div className="job-review-section"><strong>Additional requirements</strong><p>{values.additionalRequirements}</p></div>}
          <div className="job-review-facts">
            <span><strong>Timing</strong>{values.urgency.replaceAll('_', ' ').toLowerCase()}</span>
            <span><strong>Completion date</strong>{values.preferredCompletionDate || 'Flexible'}</span>
            <span><strong>Budget</strong>{values.budgetMinPkr || values.budgetMaxPkr ? `PKR ${values.budgetMinPkr || '—'}–${values.budgetMaxPkr || '—'}` : 'Not specified'}</span>
            <span><strong>Team size</strong>{values.workerCount}</span>
            <span><strong>Photos</strong>{photoCount + photos.length}</span>
          </div>
          {error && <p className="job-form-error" role="alert">{error}</p>}
          <div className="job-form-actions">
            <button className="btn btn-outline" type="button" onClick={() => setStep('edit')} disabled={busy}>Edit details</button>
            <button className="btn btn-primary" type="button" onClick={() => void publishJob()} disabled={busy}>{busy ? 'Publishing…' : 'Publish job'}</button>
          </div>
        </section>
      )}
      <style>{`
        .job-form-panel{margin-top:26px}.job-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
        .job-form-wide{grid-column:1/-1}.job-form-actions{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:18px;margin-top:22px;font-size:12px}
        .job-form-buttons{display:flex;gap:10px;flex-wrap:wrap}.job-form-error,.job-form-notice{padding:12px;border-radius:9px;font-size:14px}
        .job-form-error{background:#FEF3F2;color:#B42318}.job-form-notice{background:#edf9f7;color:#08786c}
        .job-review-section{border-top:1px solid var(--line);padding:16px 0;color:var(--navy)}.job-review-section p{white-space:pre-wrap;color:var(--slate);line-height:1.6;margin:7px 0 0}
        .job-review-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;border-top:1px solid var(--line);padding-top:16px}
        .job-review-facts span{display:grid;gap:5px;color:var(--slate)}.job-review-facts strong{font-size:11px;text-transform:uppercase;letter-spacing:.07em;color:var(--navy)}
        @media(max-width:620px){.job-form-grid{grid-template-columns:1fr}.job-form-wide{grid-column:auto}.job-review-facts{grid-template-columns:1fr}}
      `}</style>
    </div>
  );
}
