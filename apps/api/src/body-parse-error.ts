import type { NextFunction, Request, Response } from 'express';
import { httpError } from './common/http-errors';

function isBodyParserError(error: unknown): error is { type: string; status?: unknown; statusCode?: unknown } {
  if (typeof error !== 'object' || error === null || !('type' in error) || typeof error.type !== 'string') {
    return false;
  }
  const status = 'status' in error ? error.status : 'statusCode' in error ? error.statusCode : undefined;
  return typeof status === 'number' && status >= 400 && status < 500;
}

export function bodyParseErrorHandler(error: unknown, _req: Request, res: Response, next: NextFunction): void {
  if (!isBodyParserError(error)) {
    next(error);
    return;
  }
  const failure = httpError(error.type === 'entity.too.large' ? 'PAYLOAD_TOO_LARGE' : 'BAD_REQUEST');
  res.status(failure.getStatus()).json(failure.getResponse());
}
