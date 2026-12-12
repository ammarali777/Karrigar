import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { removePrivateUpload, savePrivateUpload, UploadValidationError } from '@/lib/private-uploads';

const maximumPhotos = 5;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in to add job photos.' }, { status: 401 });
  if (user.role !== 'CUSTOMER') return NextResponse.json({ error: 'Only customers can add photos to their own drafts.' }, { status: 403 });

  const { id } = await params;
  const job = await prisma.jobRequest.findUnique({
    where: { id },
    select: { customerId: true, status: true, _count: { select: { attachments: true } } },
  });
  if (!job || job.customerId !== user.id) return NextResponse.json({ error: 'Draft not found.' }, { status: 404 });
  if (job.status !== 'DRAFT') return NextResponse.json({ error: 'Photos can only be added to unpublished drafts.' }, { status: 409 });

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Photo upload could not be read.' }, { status: 400 });
  }
  const files = formData.getAll('photos').filter((value): value is File => value instanceof File && value.size > 0);
  if (files.length === 0) return NextResponse.json({ error: 'Choose at least one photo to upload.' }, { status: 400 });
  if (job._count.attachments + files.length > maximumPhotos) {
    return NextResponse.json({ error: `A job can have up to ${maximumPhotos} photos.` }, { status: 400 });
  }

  const savedUploads: Array<{ storageKey: string; contentType: string; sizeBytes: number }> = [];
  try {
    for (const file of files) savedUploads.push(await savePrivateUpload(file, 'PORTFOLIO_IMAGE'));
    await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT "id" FROM "JobRequest" WHERE "id" = ${id} FOR UPDATE`;
      const currentJob = await tx.jobRequest.findUnique({
        where: { id },
        select: { customerId: true, status: true, _count: { select: { attachments: true } } },
      });
      if (!currentJob || currentJob.customerId !== user.id || currentJob.status !== 'DRAFT') {
        throw new Error('DRAFT_CHANGED');
      }
      if (currentJob._count.attachments + savedUploads.length > maximumPhotos) {
        throw new Error('PHOTO_LIMIT_REACHED');
      }
      await tx.jobAttachment.createMany({
        data: savedUploads.map(upload => ({ jobId: id, ...upload })),
      });
      await tx.jobEvent.create({
        data: { jobId: id, actorId: user.id, eventType: 'JOB_PHOTOS_ADDED', toStatus: 'DRAFT' },
      });
    });
    return NextResponse.json({ uploaded: savedUploads.length }, { status: 201 });
  } catch (error) {
    await Promise.all(savedUploads.map(upload => removePrivateUpload(upload.storageKey)));
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    const code = error instanceof Error ? error.message : 'UNKNOWN';
    if (code === 'DRAFT_CHANGED' || code === 'PHOTO_LIMIT_REACHED') {
      return NextResponse.json({
        error: code === 'DRAFT_CHANGED' ? 'This draft changed or was published. Refresh and try again.' : `A job can have up to ${maximumPhotos} photos.`,
      }, { status: 409 });
    }
    console.error('job_photo_upload_error', code);
    return NextResponse.json({ error: 'Unable to save these photos right now.' }, { status: 500 });
  }
}
