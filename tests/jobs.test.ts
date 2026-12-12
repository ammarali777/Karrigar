import { describe, expect, it } from 'vitest';
import { jobDraftSchema, jobSchema, jobSearchSchema, offerSchema } from '../lib/validation';

describe('job search validation', () => {
  it('applies paging defaults and accepts supported filters', () => {
    expect(jobSearchSchema.parse({ query: '  electrician ', city: 'Islamabad', page: '2' })).toMatchObject({
      query: 'electrician',
      city: 'Islamabad',
      page: 2,
    });
  });

  describe('marketplace amount validation', () => {
    const job = {
      categorySlug: 'plumbing',
      title: 'Repair the kitchen sink',
      description: 'The kitchen sink is leaking and needs a new fitting.',
      city: 'Islamabad',
      area: 'F-10',
      urgency: 'FLEXIBLE',
      jobType: 'SINGLE_PROVIDER',
      workerCount: '1',
      budgetMinPkr: '0',
      budgetMaxPkr: '21474836',
      materialsResponsibility: 'TO_AGREE',
      toolsResponsibility: 'TO_AGREE',
    };

    it('accepts valid zero-to-limit budgets and rejects inverted or overflowing PKR values', () => {
      expect(jobSchema.safeParse(job).success).toBe(true);
      expect(jobSchema.safeParse({ ...job, budgetMinPkr: '100', budgetMaxPkr: '0' }).success).toBe(false);
      expect(jobSchema.safeParse({ ...job, budgetMaxPkr: '21474837' }).success).toBe(false);
    });

    it('rejects offer amounts that cannot fit the integer paisa columns', () => {
      const offer = { totalPkr: '21474836', laborPkr: '21474836', materialsPkr: '0', transportPkr: '0', scopeIncluded: 'Replace the fitting and check for leaks.' };
      expect(offerSchema.safeParse(offer).success).toBe(true);
      expect(offerSchema.safeParse({ ...offer, totalPkr: '21474837', laborPkr: '21474837' }).success).toBe(false);
    });
  });

  it('rejects invalid cities, out-of-range pages, and inverted budget filters', () => {
    expect(jobSearchSchema.safeParse({ city: 'Karachi' }).success).toBe(false);
    expect(jobSearchSchema.safeParse({ page: '1001' }).success).toBe(false);
    expect(jobSearchSchema.safeParse({ minBudgetPkr: '9000', maxBudgetPkr: '4000' }).success).toBe(false);
  });

  it('allows incomplete drafts but requires complete, valid details to publish', () => {
    expect(jobDraftSchema.safeParse({ title: 'Kitchen repair' }).success).toBe(true);
    expect(jobDraftSchema.safeParse({ title: 'x'.repeat(121) }).success).toBe(false);
    expect(jobDraftSchema.safeParse({ budgetMinPkr: '5000', budgetMaxPkr: '1000' }).success).toBe(false);
    expect(jobSchema.safeParse({ categorySlug: 'plumbing', title: 'Kitchen repair' }).success).toBe(false);
  });
});
