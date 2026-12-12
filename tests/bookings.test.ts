import { describe, expect, it } from 'vitest';
import { getBookingTransitionConflict, getDisputeTransitionConflict } from '../lib/bookings';

const participants = { customerId: 'customer-1', providerId: 'provider-1' };

describe('booking lifecycle guards', () => {
  it('allows only the assigned provider to start confirmed booked work', () => {
    expect(getBookingTransitionConflict('START_WORK', 'provider-1', participants, {
      bookingStatus: 'CONFIRMED',
      jobStatus: 'BOOKED',
    })).toBeNull();
    expect(getBookingTransitionConflict('START_WORK', 'customer-1', participants, {
      bookingStatus: 'CONFIRMED',
      jobStatus: 'BOOKED',
    })).toBe('FORBIDDEN');
  });

  it('requires completion to proceed through provider request and customer confirmation', () => {
    expect(getBookingTransitionConflict('REQUEST_COMPLETION', 'provider-1', participants, {
      bookingStatus: 'IN_PROGRESS',
      jobStatus: 'IN_PROGRESS',
    })).toBeNull();
    expect(getBookingTransitionConflict('CONFIRM_COMPLETION', 'customer-1', participants, {
      bookingStatus: 'COMPLETION_PENDING',
      jobStatus: 'COMPLETION_PENDING',
    })).toBeNull();
    expect(getBookingTransitionConflict('CONFIRM_COMPLETION', 'provider-1', participants, {
      bookingStatus: 'COMPLETION_PENDING',
      jobStatus: 'COMPLETION_PENDING',
    })).toBe('FORBIDDEN');
  });

  it('rejects non-participants and stale workflow states', () => {
    expect(getBookingTransitionConflict('CANCEL', 'stranger', participants, {
      bookingStatus: 'CONFIRMED',
      jobStatus: 'BOOKED',
    })).toBe('FORBIDDEN');
    expect(getBookingTransitionConflict('START_WORK', 'provider-1', participants, {
      bookingStatus: 'COMPLETED',
      jobStatus: 'COMPLETED',
    })).toBe('BOOKING_STATE_CONFLICT');
  });

  it('allows a participant to dispute an active booking but rejects a stranger or terminal booking', () => {
    expect(getDisputeTransitionConflict('customer-1', participants, {
      bookingStatus: 'IN_PROGRESS',
      jobStatus: 'IN_PROGRESS',
    })).toBeNull();
    expect(getDisputeTransitionConflict('stranger', participants, {
      bookingStatus: 'IN_PROGRESS',
      jobStatus: 'IN_PROGRESS',
    })).toBe('FORBIDDEN');
    expect(getDisputeTransitionConflict('provider-1', participants, {
      bookingStatus: 'COMPLETED',
      jobStatus: 'COMPLETED',
    })).toBe('BOOKING_STATE_CONFLICT');
  });
});
