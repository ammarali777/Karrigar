import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      select: { id: true, title: true, body: true, href: true, readAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    return NextResponse.json({ notifications });
  } catch (error) {
    console.error('notification_list_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to load notifications right now.' }, { status: 503 });
  }
}
