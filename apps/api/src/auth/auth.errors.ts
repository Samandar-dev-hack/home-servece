import { HttpException } from '@nestjs/common';

const ERRORS = {
  EMAIL_INVALID: { status: 400, message: "Email noto'g'ri. Namuna: ism@gmail.com" },
  PHONE_INVALID: { status: 400, message: "Telefon raqam noto'g'ri. Namuna: +998 90 123 45 67" },
  NAME_INVALID: { status: 400, message: 'Ismingizni kiriting' },
  PASSWORD_SHORT: { status: 400, message: "Parol kamida 8 ta belgidan iborat bo'lsin" },
  PASSWORD_LONG: { status: 400, message: 'Parol juda uzun' },
  ROLE_INVALID: { status: 400, message: "Rol noto'g'ri" },
  EMAIL_TAKEN: { status: 409, message: "Bu email ro'yxatdan o'tgan" },
  BAD_CREDENTIALS: { status: 401, message: "Email yoki parol noto'g'ri" },
  UNAUTHENTICATED: { status: 401, message: 'Avval tizimga kiring' },
  FORBIDDEN: { status: 403, message: "Bu sahifaga ruxsatingiz yo'q" },
  TOO_MANY_ATTEMPTS: { status: 429, message: "Juda ko'p urinish. Bir daqiqadan keyin qayta urinib ko'ring" },
  CODE_INVALID: { status: 400, message: "Kod noto'g'ri" },
  CODE_EXPIRED: { status: 400, message: "Kod muddati tugadi. Yangi kod so'rang" },
  CODE_ATTEMPTS: { status: 429, message: "Urinishlar tugadi. Yangi kod so'rang" },
  CODE_RESEND_WAIT: { status: 429, message: "Yangi kodni biroz keyin so'rang" },
  EMAIL_LIMIT: { status: 429, message: "Juda ko'p xat so'raldi. 10 daqiqadan keyin urinib ko'ring" },
  EMAIL_FAILED: { status: 502, message: "Xat yuborib bo'lmadi. Birozdan keyin qayta urinib ko'ring" },
  EMAIL_DAILY_LIMIT: { status: 429, message: "Bugun bu emailga juda ko'p xat yuborildi. Ertaga qayta urinib ko'ring" },
  EMAIL_UNAVAILABLE: { status: 503, message: "Xat xizmati vaqtincha ishlamayapti. Keyinroq urinib ko'ring" },
} as const;

export type AuthErrorCode = keyof typeof ERRORS;

export type AuthErrorExtra = { retryIn?: number };

export function authError(code: AuthErrorCode, extra: AuthErrorExtra = {}): HttpException {
  const { status, message } = ERRORS[code];
  return new HttpException({ code, message, ...extra }, status);
}
