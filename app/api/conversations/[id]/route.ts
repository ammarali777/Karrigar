import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const messageSchema = z.object({ body: z.string().trim().min(1).max(3000) });

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });
  try {
    const { id } = await params;
    const conversation = await prisma.conversation.findFirst({
      where: { id, OR: [{ customerId: user.id }, { providerId: user.id }] },
      select: { id: true, customerId: true, providerId: true, jobId: true, job: { select: { title: true } } },
    });
    if (!conversation) return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });

    const messages = await prisma.message.findMany({
      where: { conversationId: id },
      select: { id: true, senderId: true, body: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    await prisma.message.updateMany({
      where: { conversationId: id, senderId: { not: user.id }, readAt: null },
      data: { readAt: new Date() },
    });
    return NextResponse.json({
      conversation: { id, jobId: conversation.jobId, jobTitle: conversation.job.title },
      messages: messages.reverse(),
    });
  } catch (error) {
    console.error('conversation_read_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to load this conversation.' }, { status: 503 });
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });
  const parsed = messageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid message.' }, { status: 400 });

  try {
    const { id } = await params;
    const message = await prisma.$transaction(async tx => {
      const conversation = await tx.conversation.findFirst({
        where: { id, OR: [{ customerId: user.id }, { providerId: user.id }] },
        select: { id: true, jobId: true, customerId: true, providerId: true, job: { select: { title: true } } },
      });
      if (!conversation) throw new Error('CONVERSATION_NOT_FOUND');
      const created = await tx.message.create({
        data: { conversationId: id, senderId: user.id, body: parsed.data.body },
        select: { id: true, senderId: true, body: true, createdAt: true },
      });
      const recipientId = conversation.customerId === user.id ? conversation.providerId : conversation.customerId;
      await tx.notification.create({
        data: {
          userId: recipientId,
          title: 'New message',
          body: `You have a new message about “${conversation.job.title}”.`,
          href: `/messages?conversation=${conversation.id}`,
        },
      });
      return created;
    });
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'UNKNOWN';
    const status = code === 'CONVERSATION_NOT_FOUND' ? 404 : 500;
    if (status === 500) console.error('message_send_error', code);
    return NextResponse.json({ error: status === 500 ? 'Unable to send this message.' : 'Conversation not found.' }, { status });
  }
}
