import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { readPrivateUpload } from '@/lib/private-uploads';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; attachmentId: string }> },
) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in to view this photo.' }, { status: 401 });

  try {
    const { id, attachmentId } = await params;
    const job = await prisma.jobRequest.findUnique({
      where: { id },
      select: {
        customerId: true,
        categoryId: true,
        category: { select: { active: true } },
        status: true,
        expiresAt: true,
        attachments: {
          where: { id: attachmentId },
          select: { storageKey: true, contentType: true },
          take: 1,
        },
      },
    });
    const attachment = job?.attachments[0];
    if (!job || !attachment) return NextResponse.json({ error: 'Photo not found.' }, { status: 404 });

    const isOwner = job.customerId === user.id;
    let canView = isOwner;
    if (!canView && user.role === 'PROVIDER') {
      const open = ['PUBLISHED', 'RECEIVING_OFFERS'].includes(job.status)
        && (!job.expiresAt || job.expiresAt > new Date());
      const [profile, offer] = await Promise.all([
        open && job.category.active ? prisma.providerProfile.findFirst({
          where: {
            userId: user.id,
            available: true,
            verificationStatus: 'VERIFIED',
            user: { is: { status: 'ACTIVE' } },
            skills: { some: { categoryId: job.categoryId } },
          },
          select: { id: true },
        }) : Promise.resolve(null),
        !open ? prisma.offer.findFirst({
          where: { jobId: id, providerId: user.id },
          select: { id: true },
        }) : Promise.resolve(null),
      ]);
      canView = Boolean(profile || offer);
    }
    if (!canView) return NextResponse.json({ error: 'You do not have access to this photo.' }, { status: 403 });

    const bytes = await readPrivateUpload(attachment.storageKey);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        'Content-Type': attachment.contentType,
        'Content-Disposition': 'inline',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('job_photo_read_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to load this photo right now.' }, { status: 503 });
  }
}
