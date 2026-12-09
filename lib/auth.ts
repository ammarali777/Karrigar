import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';
import type { UserRole } from '@prisma/client';

const secret = () => {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error('AUTH_SECRET must be configured with at least 32 characters.');
  return new TextEncoder().encode(value);
};
export type SessionUser = { id: string; role: UserRole; name: string; email: string };
export async function createSession(user: SessionUser) {
  const token = await new SignJWT({ role: user.role, name: user.name, email: user.email })
    .setProtectedHeader({ alg: 'HS256' }).setSubject(user.id).setIssuedAt().setExpirationTime('7d').sign(secret());
  const jar = await cookies();
  jar.set('kn_session', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 });
}
export async function getSession(): Promise<SessionUser | null> {
  try {
    const jar = await cookies(); const token = jar.get('kn_session')?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub || typeof payload.role !== 'string') return null;
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, name: true, email: true, role: true, status: true } });
    if (!user || user.status !== 'ACTIVE') return null;
    return { id: user.id, name: user.name, email: user.email, role: user.role };
  } catch { return null; }
}
export async function requireUser(roles?: UserRole[]) {
  const user = await getSession();
  if (!user) throw new Error('UNAUTHENTICATED');
  if (roles && !roles.includes(user.role)) throw new Error('FORBIDDEN');
  return user;
}
