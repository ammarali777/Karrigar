import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import type { UserRole } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { createSession } from '@/lib/auth';
import { loginSchema } from '@/lib/validation';

function chooseLoginRole(userRole: UserRole, availableRoles: UserRole[]) {
  if (availableRoles.includes('SUPER_ADMIN')) return 'SUPER_ADMIN';
  return availableRoles.includes(userRole) ? userRole : availableRoles[0];
}

export async function POST(request: Request) {
  try {
    const type = request.headers.get('content-type') || '';
    const raw = type.includes('application/json')
      ? await request.json()
      : Object.fromEntries(await (await request.formData()).entries());
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) return NextResponse.json({ error: 'Enter a valid email and password.' }, { status: 400 });

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      include: { roleAssignments: { select: { role: true } } },
    });
    if (!user || user.status !== 'ACTIVE' || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return NextResponse.json({ error: 'Email or password is incorrect.' }, { status: 401 });
    }

    const availableRoles = user.roleAssignments.map(assignment => assignment.role);
    if (!availableRoles.length) {
      console.error('login_role_assignment_missing', user.id);
      return NextResponse.json({ error: 'This account needs administrator assistance before it can sign in.' }, { status: 403 });
    }
    const role = chooseLoginRole(user.role, availableRoles);
    await createSession({ id: user.id, name: user.name, email: user.email, role });
    return type.includes('application/json')
      ? NextResponse.json({ ok: true, role })
      : NextResponse.redirect(new URL(role === 'SUPER_ADMIN' ? '/admin' : '/dashboard', process.env.APP_URL || request.url), 303);
  } catch (error) {
    console.error('login_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Login is temporarily unavailable.' }, { status: 500 });
  }
}
