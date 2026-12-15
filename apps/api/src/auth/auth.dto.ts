import { z } from 'zod';
import { AuthErrorCode, authError } from './auth.errors';
import { normalizePhone } from './phone';

export const MAX_PASSWORD_BYTES = 72;
const MIN_PASSWORD_CHARS = 8;
const CODE_PATTERN = /^[0-9]{6}$/;
const REGISTER_CODES: readonly string[] = ['PHONE_INVALID', 'NAME_INVALID', 'PASSWORD_SHORT', 'PASSWORD_LONG', 'ROLE_INVALID'];

function fail(code: AuthErrorCode) {
  return { error: code };
}

function isRegisterCode(value: unknown): value is AuthErrorCode {
  return typeof value === 'string' && REGISTER_CODES.includes(value);
}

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

const registerSchema = z.object({ phone, fullName, password, role });

export type RegisterInput = z.infer<typeof registerSchema>;

export function parseRegister(body: unknown): RegisterInput {
  const result = registerSchema.safeParse(body ?? {});
  if (!result.success) {
    const code = result.error.issues[0]?.message;
    throw authError(isRegisterCode(code) ? code : 'PHONE_INVALID');
  }
  return result.data;
}

export type LoginInput = { phone: string | null; password: string | null };

export function parseLogin(body: unknown): LoginInput {
  const raw = asObject(body);
  return {
    phone: typeof raw.phone === 'string' ? normalizePhone(raw.phone) : null,
    password: typeof raw.password === 'string' ? raw.password : null,
  };
}

function asObject(body: unknown): Record<string, unknown> {
  return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
}

function requirePhone(value: unknown): string {
  const normalized = typeof value === 'string' ? normalizePhone(value) : null;
  if (normalized === null) throw authError('PHONE_INVALID');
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

export type PhoneInput = { phone: string };
export type CodeInput = { phone: string; code: string };
export type ResetInput = { phone: string; code: string; password: string };

export function parsePhone(body: unknown): PhoneInput {
  return { phone: requirePhone(asObject(body).phone) };
}

export function parseCode(body: unknown): CodeInput {
  const raw = asObject(body);
  return { phone: requirePhone(raw.phone), code: requireCode(raw.code) };
}

export function parseReset(body: unknown): ResetInput {
  const raw = asObject(body);
  return { phone: requirePhone(raw.phone), code: requireCode(raw.code), password: requirePassword(raw.password) };
}
