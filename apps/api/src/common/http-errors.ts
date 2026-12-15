import { HttpException } from '@nestjs/common';

const ERRORS = {
  BAD_REQUEST: { status: 400, message: "So'rov noto'g'ri tuzilgan. Sahifani yangilab, qayta urinib ko'ring" },
  PAYLOAD_TOO_LARGE: { status: 413, message: "Yuborilgan ma'lumot juda katta" },
} as const;

export type HttpErrorCode = keyof typeof ERRORS;

export function httpError(code: HttpErrorCode): HttpException {
  const { status, message } = ERRORS[code];
  return new HttpException({ code, message }, status);
}

export function httpErrorBody(code: HttpErrorCode): { code: HttpErrorCode; message: string } {
  return { code, message: ERRORS[code].message };
}
