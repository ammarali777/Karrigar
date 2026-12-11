import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PATCH(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });
  const { id } = await params;
  try {
    const updated = await prisma.notification.updateMany({
      where: { id, userId: user.id, readAt: null },
      data: { readAt: new Date() },
    });
    if (!updated.count) {
      const exists = await prisma.notification.findFirst({ where: { id, userId: user.id }, select: { id: true } });
      if (!exists) return NextResponse.json({ error: 'Notification not found.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('notification_update_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to update this notification.' }, { status: 503 });
  }
}
