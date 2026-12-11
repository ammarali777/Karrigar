import { NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import { z } from 'zod';
import { createSession, getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const switchSchema = z.object({ role: z.nativeEnum(UserRole) });

export async function POST(request: Request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in to switch accounts.' }, { status: 401 });

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Choose a valid account.' }, { status: 400 });
  }
  const parsed = switchSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: 'Choose a valid account.' }, { status: 400 });
  if (!user.availableRoles.includes(parsed.data.role)) {
    return NextResponse.json({ error: 'That account is not assigned to your user.' }, { status: 403 });
  }
  if (parsed.data.role === user.role) {
    return NextResponse.json({ ok: true, redirectTo: user.role === 'SUPER_ADMIN' ? '/admin' : '/dashboard' });
  }

  try {
    await createSession({ id: user.id, name: user.name, email: user.email, role: parsed.data.role });
    const redirectTo = parsed.data.role === 'SUPER_ADMIN' ? '/admin' : '/dashboard';
    return NextResponse.json({ ok: true, redirectTo });
  } catch (error) {
    console.error('account_switch_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to switch accounts right now.' }, { status: 500 });
  }
}
