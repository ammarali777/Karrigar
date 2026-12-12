import type { BookingStatus, JobStatus } from '@prisma/client';

export type BookingTransitionAction = 'START_WORK' | 'REQUEST_COMPLETION' | 'CONFIRM_COMPLETION' | 'CANCEL';

export const bookingTransitions: Record<BookingTransitionAction, {
  actor: 'CUSTOMER' | 'PROVIDER' | 'PARTICIPANT';
  fromBooking: BookingStatus;
  toBooking: BookingStatus;
  fromJob: JobStatus;
  toJob: JobStatus;
}> = {
  START_WORK: { actor: 'PROVIDER', fromBooking: 'CONFIRMED', toBooking: 'IN_PROGRESS', fromJob: 'BOOKED', toJob: 'IN_PROGRESS' },
  REQUEST_COMPLETION: { actor: 'PROVIDER', fromBooking: 'IN_PROGRESS', toBooking: 'COMPLETION_PENDING', fromJob: 'IN_PROGRESS', toJob: 'COMPLETION_PENDING' },
  CONFIRM_COMPLETION: { actor: 'CUSTOMER', fromBooking: 'COMPLETION_PENDING', toBooking: 'COMPLETED', fromJob: 'COMPLETION_PENDING', toJob: 'COMPLETED' },
  CANCEL: { actor: 'PARTICIPANT', fromBooking: 'CONFIRMED', toBooking: 'CANCELLED', fromJob: 'BOOKED', toJob: 'CANCELLED' },
};

export function getBookingTransitionConflict(
  action: BookingTransitionAction,
  userId: string,
  participants: { customerId: string; providerId: string },
  state: { bookingStatus: string; jobStatus: string },
) {
  const transition = bookingTransitions[action];
  const isCustomer = participants.customerId === userId;
  const isProvider = participants.providerId === userId;
  if (!isCustomer && !isProvider) return 'FORBIDDEN';
  if (transition.actor === 'CUSTOMER' && !isCustomer) return 'FORBIDDEN';
  if (transition.actor === 'PROVIDER' && !isProvider) return 'FORBIDDEN';
  if (state.bookingStatus !== transition.fromBooking || state.jobStatus !== transition.fromJob) return 'BOOKING_STATE_CONFLICT';
  return null;
}

export function getDisputeTransitionConflict(
  userId: string,
  participants: { customerId: string; providerId: string },
  state: { bookingStatus: string; jobStatus: string },
) {
  if (participants.customerId !== userId && participants.providerId !== userId) return 'FORBIDDEN';
  const expectedJobStatus: Record<string, string> = {
    CONFIRMED: 'BOOKED',
    IN_PROGRESS: 'IN_PROGRESS',
    COMPLETION_PENDING: 'COMPLETION_PENDING',
  };
  if (expectedJobStatus[state.bookingStatus] !== state.jobStatus) return 'BOOKING_STATE_CONFLICT';
  return null;
}
