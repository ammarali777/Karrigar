import { NextResponse } from 'next/server';
import { createSession, getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { providerApplicationSchema } from '@/lib/validation';

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in to apply as a service provider.' }, { status: 401 });
  if (user.role !== 'CUSTOMER') return NextResponse.json({ error: 'Switch to your customer account to apply.' }, { status: 403 });
  if (user.availableRoles.includes('PROVIDER')) {
    return NextResponse.json({ error: 'A provider account is already assigned to this user.' }, { status: 409 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Provider details could not be read.' }, { status: 400 });
  }
  const parsed = providerApplicationSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Review your provider details.' }, { status: 400 });
  }

  try {
    const categories = await prisma.category.findMany({
      where: { slug: { in: parsed.data.categorySlugs }, active: true },
      select: { id: true, slug: true },
    });
    if (categories.length !== parsed.data.categorySlugs.length) {
      return NextResponse.json({ error: 'One or more selected services are unavailable.' }, { status: 400 });
    }

    await prisma.$transaction(async transaction => {
      await transaction.providerProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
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
          verificationStatus: 'PENDING',
          skills: { create: categories.map(category => ({ categoryId: category.id })) },
        },
        update: {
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
          verificationStatus: 'PENDING',
          verificationReason: null,
          skills: {
            deleteMany: {},
            create: categories.map(category => ({ categoryId: category.id })),
          },
        },
      });
      await transaction.userRoleAssignment.create({
        data: { userId: user.id, role: 'PROVIDER', assignedById: user.id },
      });
      await transaction.auditLog.create({
        data: {
          actorId: user.id,
          action: 'PROVIDER_ACCOUNT_APPLIED',
          entityType: 'USER',
          entityId: user.id,
        },
      });
    });

    await createSession({ id: user.id, name: user.name, email: user.email, role: 'PROVIDER' });
    return NextResponse.json({ ok: true, redirectTo: '/dashboard' }, { status: 201 });
  } catch (error) {
    console.error('provider_application_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to submit your provider application.' }, { status: 500 });
  }
}
