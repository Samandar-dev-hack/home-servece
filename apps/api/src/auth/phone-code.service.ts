import { Injectable } from '@nestjs/common';
import { PhoneCode, PhoneCodePurpose, Prisma, Role } from '@prisma/client';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { authError } from './auth.errors';

export const CODE_TTL_SECONDS = 300;
export const RESEND_SECONDS = 60;
export const MAX_ATTEMPTS = 5;
const LIMIT_WINDOW_SECONDS = 600;
const LIMIT_PER_WINDOW = 3;

export type PendingRegistration = { fullName: string; role: Role; passwordHash: string };

export function smsText(code: string): string {
  return `Home Service tasdiqlash kodi: ${code}. Kodni hech kimga aytmang.`;
}

@Injectable()
export class PhoneCodeService {
  private readonly secret: string;

  constructor(private readonly prisma: PrismaService) {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET yo'q: kodlarni xeshlab bo'lmaydi");
    this.secret = secret;
  }

  async issue(phone: string, purpose: PhoneCodePurpose, pending?: PendingRegistration): Promise<{ id: number; code: string }> {
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const now = new Date();
    const row = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${phone}))`;
      const recent = await tx.phoneCode.findMany({
        where: { phone, createdAt: { gt: new Date(now.getTime() - LIMIT_WINDOW_SECONDS * 1000) } },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      });
      const waitMs = recent.length > 0 ? recent[0].createdAt.getTime() + RESEND_SECONDS * 1000 - now.getTime() : 0;
      if (waitMs > 0) throw authError('CODE_RESEND_WAIT', { retryIn: Math.ceil(waitMs / 1000) });
      if (recent.length >= LIMIT_PER_WINDOW) throw authError('SMS_LIMIT');
      await tx.phoneCode.updateMany({ where: { phone, purpose, consumedAt: null }, data: { consumedAt: now } });
      return tx.phoneCode.create({
        data: {
          phone,
          purpose,
          codeHash: this.hash(phone, purpose, code),
          expiresAt: new Date(now.getTime() + CODE_TTL_SECONDS * 1000),
          createdAt: now,
          ...pending,
        },
        select: { id: true },
      });
    });
    return { id: row.id, code };
  }

  async discard(id: number): Promise<void> {
    await this.prisma.phoneCode.deleteMany({ where: { id } });
  }

  async check(phone: string, purpose: PhoneCodePurpose, code: string): Promise<PhoneCode> {
    const row = await this.prisma.phoneCode.findFirst({ where: { phone, purpose, consumedAt: null }, orderBy: { id: 'desc' } });
    if (!row || row.expiresAt.getTime() <= Date.now()) throw authError('CODE_EXPIRED');
    if (row.attempts >= MAX_ATTEMPTS) throw authError('CODE_ATTEMPTS');
    if (this.matches(row, code)) return row;
    const counted = await this.prisma.$queryRaw<{ attempts: number }[]>`
      UPDATE "PhoneCode" SET "attempts" = "attempts" + 1
      WHERE "id" = ${row.id} AND "attempts" < ${MAX_ATTEMPTS}
      RETURNING "attempts"`;
    const attempts = counted[0]?.attempts ?? MAX_ATTEMPTS;
    throw authError(attempts >= MAX_ATTEMPTS ? 'CODE_ATTEMPTS' : 'CODE_INVALID');
  }

  async consume(tx: Prisma.TransactionClient, row: PhoneCode): Promise<void> {
    const now = new Date();
    const { count } = await tx.phoneCode.updateMany({
      where: { id: row.id, consumedAt: null, attempts: { lt: MAX_ATTEMPTS }, expiresAt: { gt: now } },
      data: { consumedAt: now },
    });
    if (count !== 1) throw authError('CODE_EXPIRED');
  }

  private hash(phone: string, purpose: PhoneCodePurpose, code: string): string {
    return createHmac('sha256', this.secret).update(`${purpose}:${phone}:${code}`).digest('hex');
  }

  private matches(row: PhoneCode, code: string): boolean {
    const expected = Buffer.from(row.codeHash, 'hex');
    const actual = Buffer.from(this.hash(row.phone, row.purpose, code), 'hex');
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }
}
