import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const settingsSchema = z.object({ registrationEnabled: z.boolean() });

export async function PATCH(request: Request) {
  const actor = await getSession();
  if (!actor) return NextResponse.json({ error: 'Please log in.' }, { status: 401 });
  if (actor.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'Super Admin access is required.' }, { status: 403 });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Platform settings could not be read.' }, { status: 400 });
  }
  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Choose a valid registration setting.' }, { status: 400 });

  try {
    const previous = await prisma.platformConfiguration.findUnique({
      where: { key: 'newRegistrationsEnabled' },
      select: { value: true },
    });
    if (previous?.value === parsed.data.registrationEnabled) return NextResponse.json({ ok: true });

    await prisma.$transaction(async transaction => {
      await transaction.platformConfiguration.upsert({
        where: { key: 'newRegistrationsEnabled' },
        create: {
          key: 'newRegistrationsEnabled',
          value: parsed.data.registrationEnabled,
          updatedById: actor.id,
        },
        update: {
          value: parsed.data.registrationEnabled,
          updatedById: actor.id,
        },
      });
      await transaction.auditLog.create({
        data: {
          actorId: actor.id,
          action: parsed.data.registrationEnabled ? 'PUBLIC_REGISTRATION_ENABLED' : 'PUBLIC_REGISTRATION_PAUSED',
          entityType: 'PLATFORM_CONFIGURATION',
          entityId: 'newRegistrationsEnabled',
          metadata: { enabled: parsed.data.registrationEnabled, previousValue: previous?.value ?? true },
        },
      });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('admin_platform_setting_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to save platform settings.' }, { status: 500 });
  }
}
