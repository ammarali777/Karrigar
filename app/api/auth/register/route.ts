import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { Prisma, type PrivateAssetPurpose, type UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { createSession } from '@/lib/auth';
import { customerRegistrationSchema, providerRegistrationSchema } from '@/lib/validation';
import { removePrivateUpload, savePrivateUpload, UploadValidationError } from '@/lib/private-uploads';

const maximumRequestUploadBytes = 40 * 1024 * 1024;
const maximumRequestBodyBytes = maximumRequestUploadBytes + 1024 * 1024;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getFiles(form: FormData | null, field: string) {
  const entries = form?.getAll(field) ?? [];
  const files = entries.filter((entry): entry is File => typeof entry !== 'string');
  return { files, invalid: files.length !== entries.length };
}

function isUniqueConstraintError(error: unknown): error is Prisma.PrismaClientKnownRequestError {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

async function removeSavedFiles(files: Array<{ storageKey: string }>) {
  for (const file of files) {
    try {
      await removePrivateUpload(file.storageKey);
    } catch (error) {
      console.error('registration_upload_cleanup_error', error instanceof Error ? error.message : 'unknown');
    }
  }
}

export async function POST(request: Request) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    return NextResponse.json({ error: 'Server setup incomplete: configure AUTH_SECRET.' }, { status: 503 });
  }
  try {
    const registrationSetting = await prisma.platformConfiguration.findUnique({
      where: { key: 'newRegistrationsEnabled' },
      select: { value: true },
    });
    if (registrationSetting?.value === false) {
      return NextResponse.json({ error: 'New account registration is temporarily paused.' }, { status: 403 });
    }
  } catch (error) {
    console.error('registration_settings_lookup_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Registration is temporarily unavailable.' }, { status: 503 });
  }
  const contentLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > maximumRequestBodyBytes) {
    return NextResponse.json({ error: 'The registration request is larger than the 41 MB limit.' }, { status: 413 });
  }

  let form: FormData | null = null;
  let raw: unknown;
  try {
    if (request.headers.get('content-type')?.includes('multipart/form-data')) {
      form = await request.formData();
      const registration = form.get('registration');
      if (typeof registration !== 'string') {
        return NextResponse.json({ error: 'Registration details are required.' }, { status: 400 });
      }
      raw = JSON.parse(registration);
    } else {
      raw = await request.json();
    }
  } catch {
    return NextResponse.json({ error: 'Registration details could not be read.' }, { status: 400 });
  }

  const isProvider = isRecord(raw) && raw.role === 'PROVIDER';
  const parsed = isProvider
    ? providerRegistrationSchema.safeParse(raw)
    : customerRegistrationSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid registration details.' }, { status: 400 });
  }

  const profilePicture = getFiles(form, 'profilePicture');
  const portfolioImages = getFiles(form, 'portfolioImages');
  const qualificationFiles = getFiles(form, 'qualificationFiles');
  if (profilePicture.invalid || portfolioImages.invalid || qualificationFiles.invalid) {
    return NextResponse.json({ error: 'One or more uploaded files are invalid.' }, { status: 400 });
  }
  if (profilePicture.files.length > 1 || portfolioImages.files.length > 8 || qualificationFiles.files.length > 5) {
    return NextResponse.json({ error: 'Upload one profile image, up to 8 portfolio images, and up to 5 certificates.' }, { status: 400 });
  }
  if (parsed.data.role === 'CUSTOMER' && (portfolioImages.files.length || qualificationFiles.files.length)) {
    return NextResponse.json({ error: 'Portfolio uploads are only available for provider accounts.' }, { status: 400 });
  }
  const requestedFiles = [
    ...profilePicture.files.map(file => ({ file, purpose: 'PROFILE_PICTURE' as const })),
    ...portfolioImages.files.map(file => ({ file, purpose: 'PORTFOLIO_IMAGE' as const })),
    ...qualificationFiles.files.map(file => ({ file, purpose: 'QUALIFICATION_DOCUMENT' as const })),
  ];
  if (requestedFiles.reduce((total, item) => total + item.file.size, 0) > maximumRequestUploadBytes) {
    return NextResponse.json({ error: 'The combined upload size must be 40 MB or less.' }, { status: 400 });
  }

  let categoryIds: string[] = [];
  let existing: { email: string; phone: string | null } | null;
  try {
    existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: parsed.data.email, mode: 'insensitive' } },
          { phone: parsed.data.phone },
        ],
      },
      select: { email: true, phone: true },
    });
    if (parsed.data.role === 'PROVIDER') {
      const categories = await prisma.category.findMany({
        where: { slug: { in: parsed.data.categorySlugs }, active: true },
        select: { id: true, slug: true },
      });
      if (categories.length !== parsed.data.categorySlugs.length) {
        return NextResponse.json({ error: 'One or more selected services are unavailable. Refresh the page and try again.' }, { status: 400 });
      }
      categoryIds = categories.map(category => category.id);
    }
  } catch (error) {
    console.error('registration_lookup_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Registration is temporarily unavailable.' }, { status: 503 });
  }
  if (existing) {
    return NextResponse.json({ error: existing.email.toLowerCase() === parsed.data.email ? 'An account with this email already exists.' : 'An account with this phone number already exists.' }, { status: 409 });
  }

  let passwordHash: string;
  try {
    passwordHash = await bcrypt.hash(parsed.data.password, 12);
  } catch (error) {
    console.error('registration_password_hash_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Registration is temporarily unavailable.' }, { status: 500 });
  }

  const savedFiles: Array<{
    storageKey: string;
    purpose: PrivateAssetPurpose;
    contentType: string;
    sizeBytes: number;
  }> = [];
  try {
    for (const item of requestedFiles) {
      savedFiles.push(await savePrivateUpload(item.file, item.purpose));
    }
  } catch (error) {
    await removeSavedFiles(savedFiles);
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error('registration_upload_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Could not save your uploaded files. Please try again.' }, { status: 500 });
  }

  const name = `${parsed.data.firstName} ${parsed.data.lastName}`;
  const privateAssets = savedFiles.length
    ? { privateAssets: { create: savedFiles } }
    : {};

  let user: { id: string; name: string; email: string; role: UserRole };
  try {
    user = parsed.data.role === 'CUSTOMER'
      ? await prisma.user.create({
        data: {
          name,
          firstName: parsed.data.firstName,
          lastName: parsed.data.lastName,
          email: parsed.data.email,
          phone: parsed.data.phone,
          passwordHash,
          role: 'CUSTOMER',
          roleAssignments: { create: { role: 'CUSTOMER' } },
          ...privateAssets,
          customerProfile: {
            create: {
              city: parsed.data.city,
              area: parsed.data.area,
              completeAddress: parsed.data.completeAddress,
              preferredLanguage: parsed.data.preferredLanguage,
              notificationPreferences: parsed.data.notificationPreferences,
            },
          },
        },
        select: { id: true, name: true, email: true, role: true },
      })
      : await prisma.user.create({
        data: {
          name,
          firstName: parsed.data.firstName,
          lastName: parsed.data.lastName,
          email: parsed.data.email,
          phone: parsed.data.phone,
          passwordHash,
          role: 'PROVIDER',
          roleAssignments: { create: { role: 'PROVIDER' } },
          ...privateAssets,
          providerProfile: {
            create: {
              professionalTitle: parsed.data.professionalTitle,
              accountType: parsed.data.accountType,
              bio: parsed.data.bio,
              yearsExperience: parsed.data.yearsExperience,
              province: parsed.data.province,
              city: parsed.data.city,
              area: parsed.data.area,
              maxTravelDistanceKm: parsed.data.maxTravelDistanceKm,
              remoteServiceAvailable: parsed.data.remoteServiceAvailable,
              workingDays: parsed.data.workingDays,
              workingHours: parsed.data.workingHours,
              workSchedule: parsed.data.workSchedule,
              emergencyAvailable: parsed.data.emergencyAvailable,
              pricingModel: parsed.data.pricingModel,
              fixedPricePaisa: parsed.data.fixedPricePkr ? parsed.data.fixedPricePkr * 100 : null,
              hourlyRatePaisa: parsed.data.hourlyRatePkr ? parsed.data.hourlyRatePkr * 100 : null,
              projectRatePaisa: parsed.data.projectRatePkr ? parsed.data.projectRatePkr * 100 : null,
              portfolioDescription: parsed.data.portfolioDescription,
              serviceAreas: parsed.data.serviceAreas,
              profileCompletion: 100,
              skills: { create: categoryIds.map(categoryId => ({ categoryId })) },
            },
          },
        },
        select: { id: true, name: true, email: true, role: true },
      });

  } catch (error) {
    await removeSavedFiles(savedFiles);
    if (isUniqueConstraintError(error)) {
      return NextResponse.json({ error: 'An account with this email or phone number already exists.' }, { status: 409 });
    }
    console.error('register_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Could not create account. Please try again.' }, { status: 500 });
  }

  try {
    await createSession(user);
  } catch (error) {
    console.error('registration_session_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Your account was created, but automatic sign-in failed. Please log in.' }, { status: 500 });
  }
  return NextResponse.json({ user }, { status: 201 });
}
