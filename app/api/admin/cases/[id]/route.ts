import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const caseResolutionSchema = z.object({ resolution: z.string().trim().min(5).max(2000) });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getSession();
  if (!actor) return NextResponse.json({ error: 'Please log in.' }, { status: 401 });
  if (actor.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'Super Admin access is required.' }, { status: 403 });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'The case resolution could not be read.' }, { status: 400 });
  }
  const parsed = caseResolutionSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Enter a resolution of at least five characters.' }, { status: 400 });

  const { id } = await params;
  try {
    const result = await prisma.$transaction(async transaction => {
      const updated = await transaction.supportCase.updateMany({
        where: { id, status: { not: 'RESOLVED' } },
        data: { status: 'RESOLVED', resolution: parsed.data.resolution, assignedToId: actor.id },
      });
      if (updated.count !== 1) return false;
      await transaction.auditLog.create({
        data: {
          actorId: actor.id,
          action: 'SUPPORT_CASE_RESOLVED',
          entityType: 'SUPPORT_CASE',
          entityId: id,
          metadata: { resolution: parsed.data.resolution },
        },
      });
      return true;
    });
    if (!result) return NextResponse.json({ error: 'The case was not found or has already been resolved.' }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('admin_case_resolution_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to resolve this case.' }, { status: 500 });
  }
}
