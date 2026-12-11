import { describe, expect, it } from 'vitest';
import { customerRegistrationSchema, providerRegistrationSchema } from '../lib/validation';

const customerRegistration = {
  role: 'CUSTOMER',
  firstName: 'Ayesha',
  lastName: 'Khan',
  email: 'AYESHA@example.com',
  phone: '+92 300 1234567',
  password: 'StrongPass123',
  confirmPassword: 'StrongPass123',
  city: 'Islamabad',
  area: 'F-10',
};

const providerRegistration = {
  role: 'PROVIDER',
  firstName: 'Hamza',
  lastName: 'Ali',
  email: 'hamza@example.com',
  phone: '0300-1234567',
  password: 'StrongPass123',
  confirmPassword: 'StrongPass123',
  professionalTitle: 'Licensed electrician',
  accountType: 'INDIVIDUAL',
  bio: 'Electrical installation and repairs.',
  yearsExperience: '5',
  categorySlugs: ['electrical', 'plumbing'],
  province: 'Punjab',
  city: 'Islamabad',
  area: 'G-11',
  serviceAreas: ['G-11', 'F-10'],
  maxTravelDistanceKm: '25',
  remoteServiceAvailable: false,
  workingDays: ['MONDAY', 'TUESDAY'],
  workingHours: '9:00 AM to 6:00 PM',
  workSchedule: 'FULL_TIME',
  emergencyAvailable: false,
  pricingModel: 'HOURLY',
  hourlyRatePkr: '2500',
};

describe('customer registration validation', () => {
  it('normalizes email and phone and applies optional preference defaults', () => {
    const result = customerRegistrationSchema.parse(customerRegistration);
    expect(result.email).toBe('ayesha@example.com');
    expect(result.phone).toBe('+923001234567');
    expect(result.notificationPreferences).toEqual({ email: true, sms: false, productUpdates: false });
  });

  it('rejects mismatched passwords and any role other than customer', () => {
    expect(customerRegistrationSchema.safeParse({ ...customerRegistration, confirmPassword: 'DifferentPass123' }).success).toBe(false);
    expect(customerRegistrationSchema.safeParse({ ...customerRegistration, role: 'ADMIN' }).success).toBe(false);
    expect(customerRegistrationSchema.safeParse({ ...customerRegistration, role: 'SUPER_ADMIN' }).success).toBe(false);
  });
});

describe('provider registration validation', () => {
  it('accepts a complete profile and normalizes prices and phone numbers', () => {
    const result = providerRegistrationSchema.parse(providerRegistration);
    expect(result.phone).toBe('03001234567');
    expect(result.yearsExperience).toBe(5);
    expect(result.hourlyRatePkr).toBe(2500);
    expect(result.categorySlugs).toEqual(['electrical', 'plumbing']);
  });

  it('requires a valid selected price, service area, and matching passwords', () => {
    expect(providerRegistrationSchema.safeParse({ ...providerRegistration, hourlyRatePkr: '' }).success).toBe(false);
    expect(providerRegistrationSchema.safeParse({ ...providerRegistration, serviceAreas: [] }).success).toBe(false);
    expect(providerRegistrationSchema.safeParse({ ...providerRegistration, confirmPassword: 'DifferentPass123' }).success).toBe(false);
    expect(providerRegistrationSchema.safeParse({ ...providerRegistration, role: 'SUPER_ADMIN' }).success).toBe(false);
  });
});
