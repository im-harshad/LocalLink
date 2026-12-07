import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { BadRequestError } from '../../utils/errors.js';

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_DOC_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

export interface StoredFile {
  storageKey: string;
  publicUrl: string | null;
  mimeType: string;
  sizeBytes: number;
  originalName: string;
}

function sanitizeExtension(mimeType: string): string {
  switch (mimeType) {
    case 'image/jpeg':
      return '.jpg';
    case 'image/png':
      return '.png';
    case 'image/webp':
      return '.webp';
    case 'application/pdf':
      return '.pdf';
    default:
      return '';
  }
}

export async function saveUploadedFile(
  file: Express.Multer.File,
  options: { folder: 'avatars' | 'services' | 'portfolio' | 'verification'; isPrivate: boolean },
): Promise<StoredFile> {
  const maxBytes = env.MAX_FILE_SIZE_MB * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new BadRequestError(`File exceeds maximum size of ${env.MAX_FILE_SIZE_MB}MB`);
  }

  const allowed = options.isPrivate ? ALLOWED_DOC_MIME : ALLOWED_IMAGE_MIME;
  if (!allowed.has(file.mimetype)) {
    throw new BadRequestError('Unsupported file type. Allowed: JPEG, PNG, WebP' + (options.isPrivate ? ', PDF' : ''));
  }

  const ext = sanitizeExtension(file.mimetype);
  const safeName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
  const rootDir = process.env.NETLIFY ? '/tmp/locallink' : process.cwd();
  const baseDir = options.isPrivate
    ? path.resolve(rootDir, env.PRIVATE_DOCS_DIR)
    : path.resolve(rootDir, env.UPLOAD_DIR);

  const targetDir = path.join(baseDir, options.folder);
  await fs.mkdir(targetDir, { recursive: true });

  const fullPath = path.join(targetDir, safeName);
  await fs.writeFile(fullPath, file.buffer);

  const storageKey = `${options.folder}/${safeName}`;
  return {
    storageKey,
    publicUrl: options.isPrivate ? null : `/uploads/${storageKey}`,
    mimeType: file.mimetype,
    sizeBytes: file.size,
    originalName: path.basename(file.originalname).slice(0, 120),
  };
}

export async function readPrivateDocument(storageKey: string): Promise<Buffer> {
  const safeKey = path.normalize(storageKey).replace(/^(\.\.(\/|\\|$))+/, '');
  const fullPath = path.resolve(process.cwd(), env.PRIVATE_DOCS_DIR, safeKey);
  return fs.readFile(fullPath);
}

export async function deleteStoredFile(storageKey: string, isPrivate: boolean): Promise<void> {
  const safeKey = path.normalize(storageKey).replace(/^(\.\.(\/|\\|$))+/, '');
  const baseDir = isPrivate
    ? path.resolve(process.cwd(), env.PRIVATE_DOCS_DIR)
    : path.resolve(process.cwd(), env.UPLOAD_DIR);
  const fullPath = path.join(baseDir, safeKey);
  await fs.unlink(fullPath).catch(() => undefined);
}
