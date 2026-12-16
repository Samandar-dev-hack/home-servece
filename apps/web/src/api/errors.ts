import type { Dictionary } from '../i18n';
import { ApiError } from './client';

export const errorCodes = [
  'NETWORK',
  'EMAIL_INVALID',
  'PHONE_INVALID',
  'NAME_INVALID',
  'PASSWORD_SHORT',
  'PASSWORD_LONG',
  'ROLE_INVALID',
  'EMAIL_TAKEN',
  'BAD_CREDENTIALS',
  'UNAUTHENTICATED',
  'TOO_MANY_ATTEMPTS',
  'FORBIDDEN',
  'NOT_FOUND',
  'INTERNAL',
  'BAD_REQUEST',
  'PAYLOAD_TOO_LARGE',
  'CODE_INVALID',
  'CODE_EXPIRED',
  'CODE_ATTEMPTS',
  'CODE_RESEND_WAIT',
  'EMAIL_LIMIT',
  'EMAIL_FAILED',
  'EMAIL_DAILY_LIMIT',
  'EMAIL_UNAVAILABLE',
] as const satisfies readonly (keyof Dictionary['errors'])[];

export type ErrorCode = (typeof errorCodes)[number];

function isErrorCode(code: string): code is ErrorCode {
  return (errorCodes as readonly string[]).includes(code);
}

export function errorText(error: unknown, t: Dictionary): string {
  if (!(error instanceof ApiError)) {
    return t.errors.unknown;
  }
  if (isErrorCode(error.code)) {
    return t.errors[error.code];
  }
  return error.message || t.errors.unknown;
}
