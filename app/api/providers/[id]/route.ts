import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const provider = await prisma.providerProfile.findFirst({
      where: {
        id,
        available: true,
        verificationStatus: 'VERIFIED',
        user: { is: { status: 'ACTIVE', roleAssignments: { some: { role: 'PROVIDER' } } } },
      },
      select: {
        id: true,
        professionalTitle: true,
        bio: true,
        city: true,
        area: true,
        yearsExperience: true,
        averageRating: true,
        reviewCount: true,
        workingDays: true,
        workingHours: true,
        emergencyAvailable: true,
        pricingModel: true,
        fixedPricePaisa: true,
        hourlyRatePaisa: true,
        projectRatePaisa: true,
        user: {
          select: {
            name: true,
            reviewsReceived: {
              where: { booking: { is: { status: 'COMPLETED' } } },
              select: {
                rating: true,
                comment: true,
                createdAt: true,
                author: { select: { name: true } },
              },
              orderBy: { createdAt: 'desc' },
              take: 10,
            },
          },
        },
        skills: { select: { category: { select: { name: true, slug: true } } } },
      },
    });
    if (!provider) return NextResponse.json({ error: 'Professional not found.' }, { status: 404 });
    return NextResponse.json({
      provider: {
        id: provider.id,
        name: provider.user.name,
        title: provider.professionalTitle,
        bio: provider.bio,
        city: provider.city,
        area: provider.area,
        yearsExperience: provider.yearsExperience,
        averageRating: provider.averageRating,
        reviewCount: provider.reviewCount,
        workingDays: provider.workingDays,
        workingHours: provider.workingHours,
        emergencyAvailable: provider.emergencyAvailable,
        pricingModel: provider.pricingModel,
        fixedPricePaisa: provider.fixedPricePaisa,
        hourlyRatePaisa: provider.hourlyRatePaisa,
        projectRatePaisa: provider.projectRatePaisa,
        skills: provider.skills.map(skill => skill.category),
        reviews: provider.user.reviewsReceived,
      },
    });
  } catch (error) {
    console.error('provider_detail_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to load this professional right now.' }, { status: 503 });
  }
}
