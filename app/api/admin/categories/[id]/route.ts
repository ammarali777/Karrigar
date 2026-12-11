import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const categoryUpdateSchema = z.object({
  active: z.boolean(),
  priority: z.number().int().min(1).max(3),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getSession();
  if (!actor) return NextResponse.json({ error: 'Please log in.' }, { status: 401 });
  if (actor.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'Super Admin access is required.' }, { status: 403 });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Category settings could not be read.' }, { status: 400 });
  }
  const parsed = categoryUpdateSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Choose a valid active state and priority.' }, { status: 400 });

  const { id } = await params;
  try {
    const category = await prisma.category.findUnique({ where: { id }, select: { id: true, active: true, priority: true } });
    if (!category) return NextResponse.json({ error: 'Category not found.' }, { status: 404 });
    if (category.active === parsed.data.active && category.priority === parsed.data.priority) {
      return NextResponse.json({ ok: true });
    }

    await prisma.$transaction(async transaction => {
      await transaction.category.update({
        where: { id },
        data: parsed.data,
      });
      await transaction.auditLog.create({
        data: {
          actorId: actor.id,
          action: 'CATEGORY_SETTINGS_UPDATED',
          entityType: 'CATEGORY',
          entityId: id,
          metadata: {
            previousActive: category.active,
            active: parsed.data.active,
            previousPriority: category.priority,
            priority: parsed.data.priority,
          },
        },
      });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('admin_category_update_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to update category settings.' }, { status: 500 });
  }
}
