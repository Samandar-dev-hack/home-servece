import { z } from 'zod';
import { AuthErrorCode, authError } from './auth.errors';
import { normalizeEmail } from './email';
import { normalizePhone } from './phone';

export const MAX_PASSWORD_BYTES = 72;
const MIN_PASSWORD_CHARS = 8;
const CODE_PATTERN = /^[0-9]{6}$/;
const REGISTER_CODES: readonly string[] = [
  'EMAIL_INVALID',
  'PHONE_INVALID',
  'NAME_INVALID',
  'PASSWORD_SHORT',
  'PASSWORD_LONG',
  'ROLE_INVALID',
];

function fail(code: AuthErrorCode) {
  return { error: code };
}

function isRegisterCode(value: unknown): value is AuthErrorCode {
  return typeof value === 'string' && REGISTER_CODES.includes(value);
}

const email = z.string(fail('EMAIL_INVALID')).transform((value, ctx) => {
  const normalized = normalizeEmail(value);
  if (normalized === null) {
    ctx.addIssue({ code: 'custom', message: 'EMAIL_INVALID' });
    return z.NEVER;
  }
  return normalized;
});

const phone = z.string(fail('PHONE_INVALID')).transform((value, ctx) => {
  const normalized = normalizePhone(value);
  if (normalized === null) {
    ctx.addIssue({ code: 'custom', message: 'PHONE_INVALID' });
    return z.NEVER;
  }
  return normalized;
});

const fullName = z
  .string(fail('NAME_INVALID'))
  .transform((value) => value.trim())
  .pipe(z.string().min(2, fail('NAME_INVALID')).max(80, fail('NAME_INVALID')));

const password = z
  .string(fail('PASSWORD_SHORT'))
  .refine((value) => Array.from(value).length >= MIN_PASSWORD_CHARS, fail('PASSWORD_SHORT'))
  .refine((value) => Buffer.byteLength(value, 'utf8') <= MAX_PASSWORD_BYTES, fail('PASSWORD_LONG'));

const role = z.enum(['CUSTOMER', 'MASTER'], fail('ROLE_INVALID'));

const registerSchema = z.object({ email, phone, fullName, password, role });

export type RegisterInput = z.infer<typeof registerSchema>;

export function parseRegister(body: unknown): RegisterInput {
  const result = registerSchema.safeParse(body ?? {});
  if (!result.success) {
    const code = result.error.issues[0]?.message;
    throw authError(isRegisterCode(code) ? code : 'EMAIL_INVALID');
  }
  return result.data;
}

export type LoginInput = { email: string | null; password: string | null };

export function parseLogin(body: unknown): LoginInput {
  const raw = asObject(body);
  return {
    email: typeof raw.email === 'string' ? normalizeEmail(raw.email) : null,
    password: typeof raw.password === 'string' ? raw.password : null,
  };
}

function asObject(body: unknown): Record<string, unknown> {
  return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
}

function requireEmail(value: unknown): string {
  const normalized = typeof value === 'string' ? normalizeEmail(value) : null;
  if (normalized === null) throw authError('EMAIL_INVALID');
  return normalized;
}

function requireCode(value: unknown): string {
  if (typeof value !== 'string' || !CODE_PATTERN.test(value)) throw authError('CODE_INVALID');
  return value;
}

function requirePassword(value: unknown): string {
  const result = password.safeParse(value);
  if (result.success) return result.data;
  throw authError(result.error.issues[0]?.message === 'PASSWORD_LONG' ? 'PASSWORD_LONG' : 'PASSWORD_SHORT');
}

export type EmailInput = { email: string };
export type CodeInput = { email: string; code: string };
export type ResetInput = { email: string; code: string; password: string };

export function parseEmail(body: unknown): EmailInput {
  return { email: requireEmail(asObject(body).email) };
}

export function parseCode(body: unknown): CodeInput {
  const raw = asObject(body);
  return { email: requireEmail(raw.email), code: requireCode(raw.code) };
}

export function parseReset(body: unknown): ResetInput {
  const raw = asObject(body);
  return { email: requireEmail(raw.email), code: requireCode(raw.code), password: requirePassword(raw.password) };
}
