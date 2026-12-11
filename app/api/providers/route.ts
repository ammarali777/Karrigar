import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { providerSearchSchema } from '@/lib/validation';

const pageSize = 12;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = providerSearchSchema.safeParse(Object.fromEntries(
    [...searchParams.entries()].filter(([, value]) => value.trim() !== ''),
  ));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid provider filters.' }, { status: 400 });
  const filters = parsed.data;
  const or: Prisma.ProviderProfileWhereInput[] = filters.query ? [
    { professionalTitle: { contains: filters.query, mode: 'insensitive' } },
    { bio: { contains: filters.query, mode: 'insensitive' } },
    { city: { contains: filters.query, mode: 'insensitive' } },
    { area: { contains: filters.query, mode: 'insensitive' } },
    { user: { is: { name: { contains: filters.query, mode: 'insensitive' } } } },
    { skills: { some: { category: { is: { name: { contains: filters.query, mode: 'insensitive' } } } } } },
  ] : [];
  const where: Prisma.ProviderProfileWhereInput = {
    available: true,
    verificationStatus: 'VERIFIED',
    user: { is: { status: 'ACTIVE', roleAssignments: { some: { role: 'PROVIDER' } } } },
    ...(filters.city ? { city: filters.city } : {}),
    ...(filters.category ? { skills: { some: { category: { is: { slug: filters.category, active: true } } } } } : {}),
    ...(or.length ? { OR: or } : {}),
  };

  try {
    const [total, providers] = await Promise.all([
      prisma.providerProfile.count({ where }),
      prisma.providerProfile.findMany({
        where,
        select: {
          id: true,
          professionalTitle: true,
          bio: true,
          city: true,
          area: true,
          yearsExperience: true,
          averageRating: true,
          reviewCount: true,
          user: { select: { name: true } },
          skills: { select: { category: { select: { name: true, slug: true } } } },
        },
        orderBy: [{ averageRating: 'desc' }, { reviewCount: 'desc' }, { updatedAt: 'desc' }],
        skip: (filters.page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return NextResponse.json({
      providers: providers.map(provider => ({
        id: provider.id,
        name: provider.user.name,
        title: provider.professionalTitle,
        bio: provider.bio,
        city: provider.city,
        area: provider.area,
        yearsExperience: provider.yearsExperience,
        averageRating: provider.averageRating,
        reviewCount: provider.reviewCount,
        skills: provider.skills.map(skill => skill.category),
      })),
      pagination: { page: filters.page, pageSize, total, pageCount: Math.max(1, Math.ceil(total / pageSize)) },
    });
  } catch (error) {
    console.error('provider_list_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to load professionals right now.' }, { status: 503 });
  }
}
