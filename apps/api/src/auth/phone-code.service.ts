import { Injectable, Logger } from '@nestjs/common';
import { PhoneCode, PhoneCodePurpose, Prisma, Role } from '@prisma/client';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { authError } from './auth.errors';

export const CODE_TTL_SECONDS = 300;
export const RESEND_SECONDS = 60;
export const MAX_ATTEMPTS = 5;
const LIMIT_WINDOW_SECONDS = 600;
const LIMIT_PER_WINDOW = 3;
const DAY_SECONDS = 24 * 60 * 60;
const DAILY_SMS_PER_PHONE = 10;
const DAILY_WRONG_PER_PHONE = 15;
const DEFAULT_DAILY_BUDGET = 500;
const FORGET_PENDING = { fullName: null, role: null, passwordHash: null, nonceHash: null };

export type PendingRegistration = { fullName: string; role: Role; passwordHash: string };
export type IssueOptions = { activate: boolean; pending?: PendingRegistration; nonce?: string };

type Db = Prisma.TransactionClient;

export function smsText(code: string): string {
  return `Home Service tasdiqlash kodi: ${code}. Kodni hech kimga aytmang.`;
}

function secondsAgo(now: Date, seconds: number): Date {
  return new Date(now.getTime() - seconds * 1000);
}

function dailyBudget(raw: string | undefined): number {
  const value = Number.parseInt(raw ?? '', 10);
  return Number.isInteger(value) && value >= 0 ? value : DEFAULT_DAILY_BUDGET;
}

@Injectable()
export class PhoneCodeService {
  private readonly logger = new Logger(PhoneCodeService.name);
  private readonly key: Buffer;
  private readonly budget: number;

  constructor(private readonly prisma: PrismaService) {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET yo'q: kodlarni xeshlab bo'lmaydi");
    this.key = createHmac('sha256', secret).update('phone-code').digest();
    this.budget = dailyBudget(process.env.SMS_DAILY_BUDGET);
  }

  async assertCanIssue(phone: string): Promise<void> {
    await this.checkLimits(this.prisma, phone, new Date());
  }

  async issue(phone: string, purpose: PhoneCodePurpose, options: IssueOptions): Promise<{ id: number; code: string }> {
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const now = new Date();
    await this.prisma.phoneCode.deleteMany({ where: { createdAt: { lt: secondsAgo(now, DAY_SECONDS) } } });
    const row = await this.prisma.$transaction(async (tx) => {
      await this.lock(tx, phone);
      await this.checkLimits(tx, phone, now);
      if (options.activate) await this.voidOthers(tx, phone, purpose, null, now);
      return tx.phoneCode.create({
        data: {
          phone,
          purpose,
          codeHash: this.codeHash(phone, purpose, code),
          expiresAt: new Date(now.getTime() + CODE_TTL_SECONDS * 1000),
          createdAt: now,
          activatedAt: options.activate ? now : null,
          nonceHash: options.nonce === undefined ? null : this.nonceHash(options.nonce),
          ...options.pending,
        },
        select: { id: true },
      });
    });
    return { id: row.id, code };
  }

  async activate(id: number, phone: string, purpose: PhoneCodePurpose): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await this.voidOthers(tx, phone, purpose, id, now);
      await tx.phoneCode.updateMany({ where: { id, consumedAt: null }, data: { activatedAt: now } });
    });
  }

  async markFailed(id: number): Promise<void> {
    await this.prisma.phoneCode.updateMany({ where: { id }, data: { consumedAt: new Date(), ...FORGET_PENDING } });
  }

  async check(phone: string, purpose: PhoneCodePurpose, code: string, nonce: string | null = null): Promise<PhoneCode> {
    const now = new Date();
    const row = await this.prisma.phoneCode.findFirst({
      where: { phone, purpose, consumedAt: null, activatedAt: { not: null } },
      orderBy: { id: 'desc' },
    });
    if (!row || row.expiresAt.getTime() <= now.getTime()) throw authError('CODE_EXPIRED');
    if (row.attempts >= MAX_ATTEMPTS) throw authError('CODE_ATTEMPTS');
    if ((await this.wrongToday(this.prisma, phone, now)) >= DAILY_WRONG_PER_PHONE) throw authError('CODE_ATTEMPTS');
    if (this.sameHash(row.codeHash, this.codeHash(row.phone, row.purpose, code)) && this.nonceMatches(row, nonce)) return row;
    const exhausted = await this.prisma.$transaction(async (tx) => {
      await this.lock(tx, phone);
      const before = await this.wrongToday(tx, phone, now);
      if (before >= DAILY_WRONG_PER_PHONE) return true;
      const counted = await tx.$queryRaw<{ attempts: number }[]>`
        UPDATE "PhoneCode" SET "attempts" = "attempts" + 1
        WHERE "id" = ${row.id} AND "attempts" < ${MAX_ATTEMPTS}
        RETURNING "attempts"`;
      const attempts = counted[0]?.attempts;
      return attempts === undefined || attempts >= MAX_ATTEMPTS || before + 1 >= DAILY_WRONG_PER_PHONE;
    });
    throw authError(exhausted ? 'CODE_ATTEMPTS' : 'CODE_INVALID');
  }

  async consume(tx: Db, row: PhoneCode): Promise<void> {
    const now = new Date();
    const { count } = await tx.phoneCode.updateMany({
      where: { id: row.id, consumedAt: null, attempts: { lt: MAX_ATTEMPTS }, expiresAt: { gt: now } },
      data: { consumedAt: now, ...FORGET_PENDING },
    });
    if (count !== 1) throw authError('CODE_EXPIRED');
  }

  private async lock(tx: Db, phone: string): Promise<void> {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${phone}))`;
  }

  private async checkLimits(db: Db, phone: string, now: Date): Promise<void> {
    const today = await db.phoneCode.findMany({
      where: { phone, createdAt: { gt: secondsAgo(now, DAY_SECONDS) } },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    const waitMs = today.length > 0 ? today[0].createdAt.getTime() + RESEND_SECONDS * 1000 - now.getTime() : 0;
    if (waitMs > 0) throw authError('CODE_RESEND_WAIT', { retryIn: Math.ceil(waitMs / 1000) });
    if (today.length >= DAILY_SMS_PER_PHONE) throw authError('SMS_DAILY_LIMIT');
    const windowStart = secondsAgo(now, LIMIT_WINDOW_SECONDS).getTime();
    if (today.filter((row) => row.createdAt.getTime() > windowStart).length >= LIMIT_PER_WINDOW) throw authError('SMS_LIMIT');
    const issuedToday = await db.phoneCode.count({ where: { createdAt: { gt: secondsAgo(now, DAY_SECONDS) } } });
    if (issuedToday >= this.budget) {
      this.logger.error(`SMS kunlik byudjeti tugadi: 24 soatda ${issuedToday} ta kod, chegara ${this.budget} (SMS_DAILY_BUDGET)`);
      throw authError('SMS_UNAVAILABLE');
    }
  }

  private async wrongToday(db: Db, phone: string, now: Date): Promise<number> {
    const { _sum } = await db.phoneCode.aggregate({
      where: { phone, createdAt: { gt: secondsAgo(now, DAY_SECONDS) } },
      _sum: { attempts: true },
    });
    return _sum.attempts ?? 0;
  }

  private async voidOthers(tx: Db, phone: string, purpose: PhoneCodePurpose, keepId: number | null, now: Date): Promise<void> {
    await tx.phoneCode.updateMany({
      where: { phone, purpose, consumedAt: null, ...(keepId === null ? {} : { id: { not: keepId } }) },
      data: { consumedAt: now, ...FORGET_PENDING },
    });
  }

  private nonceMatches(row: PhoneCode, nonce: string | null): boolean {
    if (row.purpose !== 'REGISTER') return true;
    return row.nonceHash !== null && nonce !== null && this.sameHash(row.nonceHash, this.nonceHash(nonce));
  }

  private codeHash(phone: string, purpose: PhoneCodePurpose, code: string): string {
    return createHmac('sha256', this.key).update(`code:${purpose}:${phone}:${code}`).digest('hex');
  }

  private nonceHash(nonce: string): string {
    return createHmac('sha256', this.key).update(`nonce:${nonce}`).digest('hex');
  }

  private sameHash(stored: string, computed: string): boolean {
    const expected = Buffer.from(stored, 'hex');
    const actual = Buffer.from(computed, 'hex');
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }
}
