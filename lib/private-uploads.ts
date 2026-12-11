import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { PrivateAssetPurpose } from '@prisma/client';

const imageTypes = ['image/jpeg', 'image/png', 'image/webp'] as const;
const documentTypes = [...imageTypes, 'application/pdf'] as const;
const maximumSizes: Record<PrivateAssetPurpose, number> = {
  PROFILE_PICTURE: 5 * 1024 * 1024,
  PORTFOLIO_IMAGE: 8 * 1024 * 1024,
  QUALIFICATION_DOCUMENT: 10 * 1024 * 1024,
};
const extensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

export class UploadValidationError extends Error {}

function uploadDirectory() {
  return path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), '.private_uploads'));
}

function matchesFileSignature(bytes: Uint8Array, contentType: string) {
  if (contentType === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (contentType === 'image/png') return bytes.slice(0, 8).join(',') === '137,80,78,71,13,10,26,10';
  if (contentType === 'image/webp') return String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF'
    && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
  if (contentType === 'application/pdf') return String.fromCharCode(...bytes.slice(0, 5)) === '%PDF-';
  return false;
}

export async function savePrivateUpload(file: File, purpose: PrivateAssetPurpose) {
  const allowedTypes: readonly string[] = purpose === 'QUALIFICATION_DOCUMENT' ? documentTypes : imageTypes;
  if (!allowedTypes.includes(file.type)) {
    throw new UploadValidationError(purpose === 'QUALIFICATION_DOCUMENT'
      ? 'Certificates must be PDF, JPEG, PNG, or WebP files.'
      : 'Profile and portfolio uploads must be JPEG, PNG, or WebP images.');
  }
  if (file.size === 0 || file.size > maximumSizes[purpose]) {
    throw new UploadValidationError(`This file must be smaller than ${maximumSizes[purpose] / 1024 / 1024} MB.`);
  }

  const contents = new Uint8Array(await file.arrayBuffer());
  if (!matchesFileSignature(contents, file.type)) {
    throw new UploadValidationError('The uploaded file does not match its declared file type.');
  }

  const storageKey = `${randomUUID()}.${extensions[file.type]}`;
  const directory = uploadDirectory();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await writeFile(path.join(directory, storageKey), contents, { flag: 'wx', mode: 0o600 });

  return { storageKey, purpose, contentType: file.type, sizeBytes: file.size };
}

export async function readPrivateUpload(storageKey: string) {
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp|pdf)$/.test(storageKey)) {
    throw new Error('Invalid private upload key.');
  }
  return readFile(path.join(uploadDirectory(), storageKey));
}

export async function removePrivateUpload(storageKey: string) {
  try {
    await unlink(path.join(uploadDirectory(), storageKey));
  } catch (error) {
    if (!(typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT')) throw error;
  }
}
