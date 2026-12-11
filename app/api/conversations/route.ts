import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });
  try {
    const conversations = await prisma.conversation.findMany({
      where: { OR: [{ customerId: user.id }, { providerId: user.id }] },
      select: {
        id: true,
        jobId: true,
        createdAt: true,
        job: { select: { title: true } },
        customerId: true,
        providerId: true,
        messages: { orderBy: { createdAt: 'desc' }, take: 1, select: { body: true, createdAt: true, senderId: true } },
        _count: { select: { messages: { where: { readAt: null, senderId: { not: user.id } } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    const participants = await prisma.user.findMany({
      where: { id: { in: [...new Set(conversations.map(conversation => conversation.customerId === user.id ? conversation.providerId : conversation.customerId))] } },
      select: { id: true, name: true },
    });
    const names = new Map(participants.map(participant => [participant.id, participant.name]));
    return NextResponse.json({
      currentUserId: user.id,
      conversations: conversations.map(conversation => ({
        id: conversation.id,
        jobId: conversation.jobId,
        jobTitle: conversation.job.title,
        otherParty: names.get(conversation.customerId === user.id ? conversation.providerId : conversation.customerId) || 'Marketplace participant',
        lastMessage: conversation.messages[0]?.body || 'No messages yet.',
        lastMessageAt: conversation.messages[0]?.createdAt.toISOString() ?? conversation.createdAt.toISOString(),
        unreadCount: conversation._count.messages,
      })),
    });
  } catch (error) {
    console.error('conversation_list_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to load messages right now.' }, { status: 503 });
  }
}
