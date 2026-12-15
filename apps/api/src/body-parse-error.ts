import type { NextFunction, Request, Response } from 'express';
import { authError } from './auth/auth.errors';

function isBodyParserError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'type' in error && String(error.type).startsWith('entity.');
}

export function bodyParseErrorHandler(error: unknown, _req: Request, res: Response, next: NextFunction): void {
  if (!isBodyParserError(error)) {
    next(error);
    return;
  }
  const failure = authError('PHONE_INVALID');
  res.status(failure.getStatus()).json(failure.getResponse());
}
