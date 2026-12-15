import { HttpException } from '@nestjs/common';

const ERRORS = {
  PHONE_INVALID: { status: 400, message: "Telefon raqam noto'g'ri. Namuna: +998 90 123 45 67" },
  NAME_INVALID: { status: 400, message: 'Ismingizni kiriting' },
  PASSWORD_SHORT: { status: 400, message: "Parol kamida 8 ta belgidan iborat bo'lsin" },
  PASSWORD_LONG: { status: 400, message: 'Parol juda uzun' },
  ROLE_INVALID: { status: 400, message: "Rol noto'g'ri" },
  PHONE_TAKEN: { status: 409, message: "Bu raqam ro'yxatdan o'tgan" },
  BAD_CREDENTIALS: { status: 401, message: "Telefon yoki parol noto'g'ri" },
  UNAUTHENTICATED: { status: 401, message: 'Avval tizimga kiring' },
  FORBIDDEN: { status: 403, message: "Bu sahifaga ruxsatingiz yo'q" },
  TOO_MANY_ATTEMPTS: { status: 429, message: "Juda ko'p urinish. Bir daqiqadan keyin qayta urinib ko'ring" },
  CODE_INVALID: { status: 400, message: "Kod noto'g'ri" },
  CODE_EXPIRED: { status: 400, message: "Kod muddati tugadi. Yangi kod so'rang" },
  CODE_ATTEMPTS: { status: 429, message: "Urinishlar tugadi. Yangi kod so'rang" },
  CODE_RESEND_WAIT: { status: 429, message: "Yangi kodni biroz keyin so'rang" },
  SMS_LIMIT: { status: 429, message: "SMS juda ko'p so'raldi. 10 daqiqadan keyin urinib ko'ring" },
  SMS_FAILED: { status: 502, message: "SMS yuborib bo'lmadi. Birozdan keyin qayta urinib ko'ring" },
  SMS_DAILY_LIMIT: { status: 429, message: "Bugun bu raqamga juda ko'p SMS yuborildi. Ertaga qayta urinib ko'ring" },
  SMS_UNAVAILABLE: { status: 503, message: "SMS xizmati vaqtincha ishlamayapti. Keyinroq urinib ko'ring" },
} as const;

export type AuthErrorCode = keyof typeof ERRORS;

export type AuthErrorExtra = { retryIn?: number };

export function authError(code: AuthErrorCode, extra: AuthErrorExtra = {}): HttpException {
  const { status, message } = ERRORS[code];
  return new HttpException({ code, message, ...extra }, status);
}
