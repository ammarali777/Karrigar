import { describe, expect, it } from 'vitest';
import { getCounterOfferConflict } from '../lib/offers';
import { counterOfferSchema } from '../lib/validation';

const currentOffer = {
  status: 'COUNTERED',
  jobStatus: 'RECEIVING_OFFERS',
  currentRevision: 3,
  latestRevision: 3,
  latestCreatedById: 'customer-1',
  expiresAt: new Date('2027-01-01T00:00:00.000Z'),
};
const now = new Date('2026-12-10T00:00:00.000Z');

describe('counteroffer workflow guards', () => {
  it('allows the other participant to respond to the current unexpired revision', () => {
    expect(getCounterOfferConflict(currentOffer, 'provider-1', 3, now)).toBeNull();
  });

  it('rejects stale revisions and does not allow the same participant to counter twice', () => {
    expect(getCounterOfferConflict(currentOffer, 'provider-1', 2, now)).toBe('OFFER_REVISION_CONFLICT');
    expect(getCounterOfferConflict(currentOffer, 'customer-1', 3, now)).toBe('WAITING_FOR_OTHER_PARTY');
  });

  it('rejects expired, closed, and no-longer-open negotiations', () => {
    expect(getCounterOfferConflict({ ...currentOffer, expiresAt: now }, 'provider-1', 3, now)).toBe('OFFER_EXPIRED');
    expect(getCounterOfferConflict({ ...currentOffer, status: 'ACCEPTED' }, 'provider-1', 3, now)).toBe('OFFER_NOT_ACTIVE');
    expect(getCounterOfferConflict({ ...currentOffer, jobStatus: 'BOOKED' }, 'provider-1', 3, now)).toBe('JOB_NOT_OPEN');
  });
});

describe('counteroffer request validation', () => {
  it('requires an expected revision and a total matching the price breakdown', () => {
    const request = {
      expectedRevision: 3,
      totalPkr: 2500,
      laborPkr: 2000,
      materialsPkr: 300,
      transportPkr: 200,
      scopeIncluded: 'Replace the damaged pipe and test the connection.',
    };
    expect(counterOfferSchema.safeParse(request).success).toBe(true);
    expect(counterOfferSchema.safeParse({ ...request, expectedRevision: undefined }).success).toBe(false);
    expect(counterOfferSchema.safeParse({ ...request, totalPkr: 2400 }).success).toBe(false);
  });
});
