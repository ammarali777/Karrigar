type CounterOfferState = {
  status: string;
  jobStatus: string;
  currentRevision: number;
  latestRevision: number;
  latestCreatedById: string;
  expiresAt: Date | null;
};

export function getCounterOfferConflict(
  offer: CounterOfferState,
  actorId: string,
  expectedRevision: number,
  now = new Date(),
): string | null {
  if (offer.currentRevision !== expectedRevision || offer.latestRevision !== offer.currentRevision) {
    return 'OFFER_REVISION_CONFLICT';
  }
  if (offer.status !== 'ACTIVE' && offer.status !== 'COUNTERED') return 'OFFER_NOT_ACTIVE';
  if (!['PUBLISHED', 'RECEIVING_OFFERS'].includes(offer.jobStatus)) return 'JOB_NOT_OPEN';
  if (offer.expiresAt && offer.expiresAt <= now) return 'OFFER_EXPIRED';
  if (offer.latestCreatedById === actorId) return 'WAITING_FOR_OTHER_PARTY';
  return null;
}
