import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { readPrivateUpload } from '@/lib/private-uploads';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ assetId: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Please log in to view this file.' }, { status: 401 });

  const { assetId } = await params;
  try {
    const asset = await prisma.privateAsset.findUnique({
      where: { id: assetId },
      select: { userId: true, purpose: true, storageKey: true, contentType: true },
    });
    if (!asset) {
      return NextResponse.json({ error: 'File not found.' }, { status: 404 });
    }
    if (asset.userId !== user.id && (user.role !== 'SUPER_ADMIN' || asset.purpose !== 'QUALIFICATION_DOCUMENT')) {
      return NextResponse.json({ error: 'File not found.' }, { status: 404 });
    }
    if (asset.userId !== user.id) {
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: 'PRIVATE_PROVIDER_DOCUMENT_ACCESSED',
          entityType: 'PRIVATE_ASSET',
          entityId: assetId,
          metadata: { subjectUserId: asset.userId, purpose: asset.purpose },
        },
      });
    }

    const contents = await readPrivateUpload(asset.storageKey);
    return new NextResponse(new Uint8Array(contents), {
      headers: {
        'Cache-Control': 'private, no-store',
        'Content-Disposition': asset.contentType === 'application/pdf' ? 'attachment' : 'inline',
        'Content-Type': asset.contentType,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('private_asset_read_error', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Unable to load this file.' }, { status: 500 });
  }
}
