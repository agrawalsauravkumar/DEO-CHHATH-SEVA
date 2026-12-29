/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { TeamPhotoMimeType, validateTeamPhoto } from './teamPhoto';

export const MAX_DONATION_PROOF_BYTES = 5 * 1024 * 1024;
const PROOF_TOKEN_TTL_MS = 30 * 60 * 1000;

const MIME_EXTENSIONS: Record<TeamPhotoMimeType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32).toString('hex');

function getProofSigningKey(): string {
  const configured = (process.env.AUTH_SECRET || process.env.SESSION_SECRET || '').trim();
  return configured || EPHEMERAL_FALLBACK_KEY;
}

export function getDonationProofDirectory(): string {
  return path.resolve(
    process.env.DONATION_PROOF_DIR || path.join(process.cwd(), 'data', 'donation-proofs')
  );
}

export function validateDonationProof(data: Buffer, rawMimeType: string): TeamPhotoMimeType | null {
  const normalized = rawMimeType.toLowerCase().split(';')[0].trim();
  const mime = normalized === 'image/jpg' ? 'image/jpeg' : normalized;
  return validateTeamPhoto(data, mime);
}

export async function storeDonationProof(
  data: Buffer,
  mimeType: TeamPhotoMimeType
): Promise<{ fileName: string; token: string }> {
  const ext = MIME_EXTENSIONS[mimeType];
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const dir = getDonationProofDirectory();
  await mkdir(dir, { recursive: true, mode: 0o750 });
  await writeFile(path.join(dir, fileName), data, { flag: 'wx', mode: 0o640 });

  const exp = Date.now() + PROOF_TOKEN_TTL_MS;
  const payload = Buffer.from(`${fileName}|${exp}`, 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getProofSigningKey())
    .update(payload)
    .digest('base64url');

  return { fileName, token: `${payload}.${sig}` };
}

export function isValidProofFileName(fileName: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/i.test(
    fileName
  );
}

export function resolveDonationProofPath(fileName: string): string {
  if (!isValidProofFileName(fileName)) {
    throw new Error('Stored donation proof name is invalid.');
  }
  const dir = getDonationProofDirectory();
  const resolved = path.resolve(dir, fileName);
  if (!resolved.startsWith(`${dir}${path.sep}`)) {
    throw new Error('Stored donation proof path is invalid.');
  }
  return resolved;
}

export function verifyDonationProofToken(token: string): string | null {
  if (!token || typeof token !== 'string') return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!payload || !sig) return null;

  const expected = crypto
    .createHmac('sha256', getProofSigningKey())
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(sig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  let decoded = '';
  try {
    decoded = Buffer.from(payload, 'base64url').toString('utf8');
  } catch {
    return null;
  }
  const [fileName, expRaw] = decoded.split('|');
  const exp = Number(expRaw);
  if (!fileName || !isValidProofFileName(fileName) || !Number.isFinite(exp) || Date.now() > exp) {
    return null;
  }

  try {
    const fullPath = resolveDonationProofPath(fileName);
    if (!existsSync(fullPath)) return null;
    return fileName;
  } catch {
    return null;
  }
}

export async function readDonationProof(
  fileName: string
): Promise<{ data: Buffer; mimeType: TeamPhotoMimeType } | null> {
  try {
    const fullPath = resolveDonationProofPath(fileName);
    const data = await readFile(fullPath);
    const ext = fileName.split('.').pop()?.toLowerCase();
    const mimeType: TeamPhotoMimeType =
      ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    return { data, mimeType };
  } catch {
    return null;
  }
}
