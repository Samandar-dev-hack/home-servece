import type { NextFunction, Request, Response } from 'express';
import { createRequire } from 'node:module';
import { authError } from '../auth/auth.errors';
import { SESSION_COOKIE } from '../auth/auth.guard';
import { bodyParseErrorHandler } from '../body-parse-error';

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type PhotoMime = (typeof PHOTO_TYPES)[number];
export const PHOTO_EXTENSIONS: Record<PhotoMime, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

const express = createRequire(require.resolve('@nestjs/platform-express'))(
  'express',
) as typeof import('express');
const parseRaw = express.raw({ type: [...PHOTO_TYPES], limit: MAX_PHOTO_BYTES });

export function photoBody(req: Request, res: Response, next: NextFunction): void {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  if (typeof token !== 'string' || token === '') {
    const failure = authError('UNAUTHENTICATED');
    res.setHeader('Connection', 'close');
    res.status(failure.getStatus()).json(failure.getResponse());
    return;
  }
  parseRaw(req, res, (error?: unknown) => {
    if (error) bodyParseErrorHandler(error, req, res, next);
    else next();
  });
}

export function detectPhoto(body: unknown): PhotoMime | null {
  if (!Buffer.isBuffer(body)) return null;
  if (body.length >= 3 && body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff) return 'image/jpeg';
  if (body.length >= 4 && body.subarray(0, 4).equals(PNG_SIGNATURE)) return 'image/png';
  if (
    body.length >= 12 &&
    body.toString('latin1', 0, 4) === 'RIFF' &&
    body.toString('latin1', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}
