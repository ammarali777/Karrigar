import { z } from 'zod';
export const registerSchema = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email().max(254).transform(v => v.toLowerCase()), password: z.string().min(10).max(128), role: z.enum(['CUSTOMER', 'PROVIDER']).default('CUSTOMER') });
export const loginSchema = z.object({ email: z.string().trim().email().transform(v => v.toLowerCase()), password: z.string().min(1).max(128) });
const registrationAccountSchema = z.object({
  role: z.enum(['CUSTOMER', 'PROVIDER']),
  firstName: z.string().trim().min(1, 'Enter your first name.').max(60),
  lastName: z.string().trim().min(1, 'Enter your last name.').max(60),
  email: z.string().trim().email('Enter a valid email address.').max(254).transform(value => value.toLowerCase()),
  phone: z.string().trim().min(7, 'Enter a valid phone number.').max(20).regex(/^\+?[0-9][0-9\s()-]*[0-9]$/, 'Enter a valid phone number.').transform(value => value.replace(/[\s()-]/g, '')),
  password: z.string().min(10, 'Password must be at least 10 characters.').max(128),
  confirmPassword: z.string().min(10, 'Confirm your password using at least 10 characters.').max(128),
});
const matchingPasswords = (value: { password: string; confirmPassword: string }) => value.password === value.confirmPassword;
const passwordMismatch = { message: 'Passwords do not match.', path: ['confirmPassword'] as string[] };
const optionalText = (max: number) => z.string().trim().max(max).transform(value => value || undefined);
const optionalPrice = z.preprocess(value => value === '' || value === null ? undefined : value, z.coerce.number().int().min(1).max(21_000_000).optional());
const requiredNumber = (min: number, max: number, message: string) => z.union([
  z.number(),
  z.string().trim().min(1, message).transform(Number),
]).refine(Number.isFinite, message).pipe(z.number().int(message).min(min, message).max(max, message));

export const customerRegistrationSchema = registrationAccountSchema.extend({
  role: z.literal('CUSTOMER'),
  city: z.string().trim().min(2, 'Enter your city.').max(100),
  area: z.string().trim().min(2, 'Enter your area or locality.').max(100),
  completeAddress: optionalText(300).optional(),
  preferredLanguage: z.enum(['en', 'ur']).default('en'),
  notificationPreferences: z.object({
    email: z.boolean().default(true),
    sms: z.boolean().default(false),
    productUpdates: z.boolean().default(false),
  }).default({ email: true, sms: false, productUpdates: false }),
}).refine(matchingPasswords, passwordMismatch);

const providerProfessionalSchema = z.object({
  professionalTitle: z.string().trim().min(2, 'Enter your professional title.').max(100),
  accountType: z.enum(['INDIVIDUAL', 'CONTRACTOR', 'BUSINESS']),
  bio: optionalText(1200).optional(),
  yearsExperience: requiredNumber(0, 60, 'Enter your years of experience (0 to 60).'),
  categorySlugs: z.array(z.string().trim().min(1).max(80)).min(1, 'Select at least one service or skill.').max(20)
    .refine(values => new Set(values).size === values.length, 'Choose each service category only once.'),
});

const providerAvailabilitySchema = z.object({
  province: z.string().trim().min(2, 'Enter your province.').max(100),
  city: z.string().trim().min(2, 'Enter your city.').max(100),
  area: z.string().trim().min(2, 'Enter your area.').max(100),
  serviceAreas: z.array(z.string().trim().min(2, 'Each service area must contain at least 2 characters.').max(100)).min(1, 'Add at least one service area.').max(20),
  maxTravelDistanceKm: requiredNumber(0, 1000, 'Enter your maximum travel distance (0 to 1000 km).'),
  remoteServiceAvailable: z.boolean().default(false),
  workingDays: z.array(z.enum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'])).min(1, 'Choose at least one working day.').max(7),
  workingHours: z.string().trim().min(2, 'Enter your usual working hours.').max(100),
  workSchedule: z.enum(['FULL_TIME', 'PART_TIME']),
  emergencyAvailable: z.boolean().default(false),
  pricingModel: z.enum(['FIXED', 'HOURLY', 'PER_PROJECT', 'NEGOTIABLE']),
  fixedPricePkr: optionalPrice,
  hourlyRatePkr: optionalPrice,
  projectRatePkr: optionalPrice,
}).superRefine((value, context) => {
  const requiredPrice = value.pricingModel === 'FIXED'
    ? value.fixedPricePkr
    : value.pricingModel === 'HOURLY'
      ? value.hourlyRatePkr
      : value.pricingModel === 'PER_PROJECT'
        ? value.projectRatePkr
        : true;
  if (!requiredPrice) context.addIssue({ code: 'custom', message: 'Enter the rate for your selected pricing model.', path: ['pricingModel'] });
});

export const providerRegistrationSchema = registrationAccountSchema.extend({
  role: z.literal('PROVIDER'),
  ...providerProfessionalSchema.shape,
  ...providerAvailabilitySchema.shape,
  portfolioDescription: optionalText(4000).optional(),
}).superRefine((value, context) => {
  const requiredPrice = value.pricingModel === 'FIXED'
    ? value.fixedPricePkr
    : value.pricingModel === 'HOURLY'
      ? value.hourlyRatePkr
      : value.pricingModel === 'PER_PROJECT'
        ? value.projectRatePkr
        : true;
  if (!requiredPrice) context.addIssue({ code: 'custom', message: 'Enter the rate for your selected pricing model.', path: ['pricingModel'] });
  if (!matchingPasswords(value)) context.addIssue({ code: 'custom', message: 'Passwords do not match.', path: ['confirmPassword'] });
});

export const providerApplicationSchema = z.object({
  ...providerProfessionalSchema.shape,
  ...providerAvailabilitySchema.shape,
  portfolioDescription: optionalText(4000).optional(),
});
export const providerApplicationDraftSchema = z.object({
  professionalTitle: z.string().max(100).optional(),
  accountType: z.enum(['INDIVIDUAL', 'CONTRACTOR', 'BUSINESS']).optional(),
  bio: z.string().max(1200).optional(),
  yearsExperience: z.string().max(3).optional(),
  categorySlugs: z.array(z.string().max(80)).max(20).optional(),
  province: z.string().max(100).optional(),
  city: z.string().max(100).optional(),
  area: z.string().max(100).optional(),
  serviceAreas: z.string().max(2000).optional(),
  maxTravelDistanceKm: z.string().max(4).optional(),
  remoteServiceAvailable: z.boolean().optional(),
  workingDays: z.array(z.enum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'])).max(7).optional(),
  workingHours: z.string().max(100).optional(),
  workSchedule: z.enum(['FULL_TIME', 'PART_TIME']).optional(),
  emergencyAvailable: z.boolean().optional(),
  pricingModel: z.enum(['FIXED', 'HOURLY', 'PER_PROJECT', 'NEGOTIABLE']).optional(),
  fixedPricePkr: z.string().max(8).optional(),
  hourlyRatePkr: z.string().max(8).optional(),
  projectRatePkr: z.string().max(8).optional(),
  portfolioDescription: z.string().max(4000).optional(),
});

export const providerAccountStepSchema = registrationAccountSchema;
export const providerProfessionalStepSchema = providerProfessionalSchema;
export const providerAvailabilityStepSchema = providerAvailabilitySchema;
export const providerRegistrationDraftSchema = z.object({
  role: z.literal('PROVIDER').optional(),
  firstName: z.string().max(60).optional(),
  lastName: z.string().max(60).optional(),
  email: z.string().max(254).optional(),
  phone: z.string().max(20).optional(),
  professionalTitle: z.string().max(100).optional(),
  accountType: z.enum(['INDIVIDUAL', 'CONTRACTOR', 'BUSINESS']).optional(),
  bio: z.string().max(1200).optional(),
  yearsExperience: z.string().optional(),
  categorySlugs: z.array(z.string().max(80)).optional(),
  province: z.string().max(100).optional(),
  city: z.string().max(100).optional(),
  area: z.string().max(100).optional(),
  serviceAreas: z.array(z.string().max(100)).optional(),
  maxTravelDistanceKm: z.string().optional(),
  remoteServiceAvailable: z.boolean().optional(),
  workingDays: z.array(z.enum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'])).optional(),
  workingHours: z.string().max(100).optional(),
  workSchedule: z.enum(['FULL_TIME', 'PART_TIME']).optional(),
  emergencyAvailable: z.boolean().optional(),
  pricingModel: z.enum(['FIXED', 'HOURLY', 'PER_PROJECT', 'NEGOTIABLE']).optional(),
  fixedPricePkr: z.string().optional(),
  hourlyRatePkr: z.string().optional(),
  projectRatePkr: z.string().optional(),
  portfolioDescription: z.string().max(4000).optional(),
});
export const jobSchema = z.object({
  categorySlug: z.string().min(1),
  subcategoryId: z.string().optional().or(z.literal('')),
  title: z.string().trim().min(5).max(120),
  description: z.string().trim().min(15).max(3000),
  requiredSkills: z.array(z.string().trim().min(2).max(40)).max(15).default([]),
  additionalRequirements: z.string().trim().max(1500).optional().or(z.literal('')),
  preferredCompletionDate: z.preprocess(value => value === '' || value === null ? undefined : value, z.coerce.date().optional()),
  city: z.enum(['Islamabad', 'Rawalpindi']),
  area: z.string().trim().min(2).max(100),
  urgency: z.enum(['FLEXIBLE', 'SCHEDULED', 'URGENT']),
  jobType: z.enum(['SINGLE_PROVIDER', 'MULTI_WORKER']),
  workerCount: z.coerce.number().int().min(1).max(100),
  budgetMinPkr: z.preprocess(value => value === '' || value === null ? undefined : value, z.coerce.number().int().min(0).max(21_474_836).optional()),
  budgetMaxPkr: z.preprocess(value => value === '' || value === null ? undefined : value, z.coerce.number().int().min(0).max(21_474_836).optional()),
  materialsResponsibility: z.enum(['CUSTOMER', 'PROVIDER', 'TO_AGREE']),
  toolsResponsibility: z.enum(['CUSTOMER', 'PROVIDER', 'TO_AGREE']),
}).refine(value =>
  value.budgetMinPkr === undefined
  || value.budgetMaxPkr === undefined
  || value.budgetMaxPkr >= value.budgetMinPkr,
{ message: 'Maximum budget must be at least the minimum budget.', path: ['budgetMaxPkr'] });
const draftBudget = z.preprocess(
  value => value === '' ? null : value,
  z.coerce.number().int().min(0).max(21_474_836).nullable().optional(),
);
const draftWorkerCount = z.preprocess(
  value => value === '' || value === null ? undefined : value,
  z.coerce.number().int().min(1).max(100).optional(),
);
export const jobDraftSchema = z.object({
  categorySlug: z.string().max(80).optional(),
  subcategoryId: z.string().max(100).optional(),
  title: z.string().max(120).optional(),
  description: z.string().max(3000).optional(),
  requiredSkills: z.array(z.string().trim().max(40)).max(15).optional(),
  additionalRequirements: z.string().trim().max(1500).optional().or(z.literal('')),
  preferredCompletionDate: z.preprocess(
    value => value === '' || value === null ? null : value,
    z.coerce.date().nullable().optional(),
  ),
  city: z.enum(['Islamabad', 'Rawalpindi']).optional(),
  area: z.string().max(100).optional(),
  urgency: z.enum(['FLEXIBLE', 'SCHEDULED', 'URGENT']).optional(),
  jobType: z.enum(['SINGLE_PROVIDER', 'MULTI_WORKER']).optional(),
  workerCount: draftWorkerCount,
  budgetMinPkr: draftBudget,
  budgetMaxPkr: draftBudget,
  materialsResponsibility: z.enum(['CUSTOMER', 'PROVIDER', 'TO_AGREE']).optional(),
  toolsResponsibility: z.enum(['CUSTOMER', 'PROVIDER', 'TO_AGREE']).optional(),
}).refine(value =>
  value.budgetMinPkr == null
  || value.budgetMaxPkr == null
  || value.budgetMaxPkr >= value.budgetMinPkr,
{ message: 'Maximum budget must be at least the minimum budget.', path: ['budgetMaxPkr'] });
export const offerSchema = z.object({ totalPkr: z.coerce.number().int().min(1).max(21_474_836), laborPkr: z.coerce.number().int().min(0).max(21_474_836), materialsPkr: z.coerce.number().int().min(0).max(21_474_836).default(0), transportPkr: z.coerce.number().int().min(0).max(21_474_836).default(0), scopeIncluded: z.string().trim().min(5).max(1500), scopeExcluded: z.string().trim().max(1500).optional(), durationHours: z.coerce.number().int().positive().max(8760).optional(), workerCount: z.coerce.number().int().min(1).max(100).default(1) }).refine(v => v.totalPkr === v.laborPkr + v.materialsPkr + v.transportPkr, { message: 'Total must equal labor + materials + transport.' });
export const counterOfferSchema = offerSchema.extend({ expectedRevision: z.coerce.number().int().positive() });

export const jobSearchSchema = z.object({
  query: z.string().trim().max(100).default(''),
  city: z.enum(['Islamabad', 'Rawalpindi']).optional(),
  area: z.string().trim().max(100).optional(),
  category: z.string().trim().max(80).optional(),
  urgency: z.enum(['FLEXIBLE', 'SCHEDULED', 'URGENT']).optional(),
  requiredSkill: z.string().trim().max(40).optional(),
  sort: z.enum(['NEWEST', 'RELEVANT']).default('NEWEST'),
  minBudgetPkr: z.coerce.number().int().min(0).max(21_000_000).optional(),
  maxBudgetPkr: z.coerce.number().int().min(0).max(21_000_000).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
}).refine(value =>
  value.minBudgetPkr === undefined
  || value.maxBudgetPkr === undefined
  || value.maxBudgetPkr >= value.minBudgetPkr,
{ message: 'Maximum budget must be at least the minimum budget.', path: ['maxBudgetPkr'] });

export const providerSearchSchema = z.object({
  query: z.string().trim().max(100).default(''),
  city: z.enum(['Islamabad', 'Rawalpindi']).optional(),
  category: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
