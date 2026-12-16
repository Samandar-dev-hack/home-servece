import { Injectable, Logger } from '@nestjs/common';
import { EmailCode, EmailCodePurpose, Prisma, Role } from '@prisma/client';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { authError } from './auth.errors';

export const CODE_TTL_SECONDS = 300;
export const RESEND_SECONDS = 60;
export const MAX_ATTEMPTS = 5;
const LIMIT_WINDOW_SECONDS = 600;
const LIMIT_PER_WINDOW = 3;
const DAY_SECONDS = 24 * 60 * 60;
const DAILY_MAILS_PER_EMAIL = 10;
const DAILY_WRONG_PER_EMAIL = 15;
const DEFAULT_DAILY_BUDGET = 500;
const FORGET_PENDING = { fullName: null, role: null, passwordHash: null, phone: null, nonceHash: null };

export const CODE_SUBJECT = 'Home Service tasdiqlash kodi';

export type PendingRegistration = { fullName: string; role: Role; passwordHash: string; phone: string };
export type IssueOptions = { activate: boolean; pending?: PendingRegistration; nonce?: string };

type Db = Prisma.TransactionClient;

export function codeText(code: string): string {
  return `Tasdiqlash kodingiz: ${code}. Kod 5 daqiqa amal qiladi. Kodni hech kimga aytmang.`;
}

function secondsAgo(now: Date, seconds: number): Date {
  return new Date(now.getTime() - seconds * 1000);
}

function dailyBudget(raw: string | undefined): number {
  const value = Number.parseInt(raw ?? '', 10);
  return Number.isInteger(value) && value >= 0 ? value : DEFAULT_DAILY_BUDGET;
}

@Injectable()
export class EmailCodeService {
  private readonly logger = new Logger(EmailCodeService.name);
  private readonly key: Buffer;
  private readonly budget: number;

  constructor(private readonly prisma: PrismaService) {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET yo'q: kodlarni xeshlab bo'lmaydi");
    this.key = createHmac('sha256', secret).update('email-code').digest();
    this.budget = dailyBudget(process.env.EMAIL_DAILY_BUDGET);
  }

  async assertCanIssue(email: string): Promise<void> {
    await this.checkLimits(this.prisma, email, new Date());
  }

  async issue(email: string, purpose: EmailCodePurpose, options: IssueOptions): Promise<{ id: number; code: string }> {
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const now = new Date();
    await this.prisma.emailCode.deleteMany({ where: { createdAt: { lt: secondsAgo(now, DAY_SECONDS) } } });
    const row = await this.prisma.$transaction(async (tx) => {
      await this.lock(tx, email);
      await this.checkLimits(tx, email, now);
      if (options.activate) await this.voidOthers(tx, email, purpose, null, now);
      return tx.emailCode.create({
        data: {
          email,
          purpose,
          codeHash: this.codeHash(email, purpose, code),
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

  async activate(id: number, email: string, purpose: EmailCodePurpose): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      await this.voidOthers(tx, email, purpose, id, now);
      await tx.emailCode.updateMany({ where: { id, consumedAt: null }, data: { activatedAt: now } });
    });
  }

  async markFailed(id: number): Promise<void> {
    await this.prisma.emailCode.updateMany({ where: { id }, data: { consumedAt: new Date(), ...FORGET_PENDING } });
  }

  async check(email: string, purpose: EmailCodePurpose, code: string, nonce: string | null = null): Promise<EmailCode> {
    const now = new Date();
    const row = await this.prisma.emailCode.findFirst({
      where: { email, purpose, consumedAt: null, activatedAt: { not: null } },
      orderBy: { id: 'desc' },
    });
    if (!row || row.expiresAt.getTime() <= now.getTime()) throw authError('CODE_EXPIRED');
    if (row.attempts >= MAX_ATTEMPTS) throw authError('CODE_ATTEMPTS');
    if ((await this.wrongToday(this.prisma, email, now)) >= DAILY_WRONG_PER_EMAIL) throw authError('CODE_ATTEMPTS');
    if (this.sameHash(row.codeHash, this.codeHash(row.email, row.purpose, code)) && this.nonceMatches(row, nonce)) return row;
    const exhausted = await this.prisma.$transaction(async (tx) => {
      await this.lock(tx, email);
      const before = await this.wrongToday(tx, email, now);
      if (before >= DAILY_WRONG_PER_EMAIL) return true;
      const counted = await tx.$queryRaw<{ attempts: number }[]>`
        UPDATE "EmailCode" SET "attempts" = "attempts" + 1
        WHERE "id" = ${row.id} AND "attempts" < ${MAX_ATTEMPTS}
        RETURNING "attempts"`;
      const attempts = counted[0]?.attempts;
      return attempts === undefined || attempts >= MAX_ATTEMPTS || before + 1 >= DAILY_WRONG_PER_EMAIL;
    });
    throw authError(exhausted ? 'CODE_ATTEMPTS' : 'CODE_INVALID');
  }

  async consume(tx: Db, row: EmailCode): Promise<void> {
    const now = new Date();
    const { count } = await tx.emailCode.updateMany({
      where: { id: row.id, consumedAt: null, attempts: { lt: MAX_ATTEMPTS }, expiresAt: { gt: now } },
      data: { consumedAt: now, ...FORGET_PENDING },
    });
    if (count !== 1) throw authError('CODE_EXPIRED');
  }

  private async lock(tx: Db, email: string): Promise<void> {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${email}))`;
  }

  private async checkLimits(db: Db, email: string, now: Date): Promise<void> {
    const today = await db.emailCode.findMany({
      where: { email, createdAt: { gt: secondsAgo(now, DAY_SECONDS) } },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });
    const waitMs = today.length > 0 ? today[0].createdAt.getTime() + RESEND_SECONDS * 1000 - now.getTime() : 0;
    if (waitMs > 0) throw authError('CODE_RESEND_WAIT', { retryIn: Math.ceil(waitMs / 1000) });
    if (today.length >= DAILY_MAILS_PER_EMAIL) throw authError('EMAIL_DAILY_LIMIT');
    const windowStart = secondsAgo(now, LIMIT_WINDOW_SECONDS).getTime();
    if (today.filter((row) => row.createdAt.getTime() > windowStart).length >= LIMIT_PER_WINDOW) throw authError('EMAIL_LIMIT');
    const issuedToday = await db.emailCode.count({ where: { createdAt: { gt: secondsAgo(now, DAY_SECONDS) } } });
    if (issuedToday >= this.budget) {
      this.logger.error(`Email kunlik byudjeti tugadi: 24 soatda ${issuedToday} ta kod, chegara ${this.budget} (EMAIL_DAILY_BUDGET)`);
      throw authError('EMAIL_UNAVAILABLE');
    }
  }

  private async wrongToday(db: Db, email: string, now: Date): Promise<number> {
    const { _sum } = await db.emailCode.aggregate({
      where: { email, createdAt: { gt: secondsAgo(now, DAY_SECONDS) } },
      _sum: { attempts: true },
    });
    return _sum.attempts ?? 0;
  }

  private async voidOthers(tx: Db, email: string, purpose: EmailCodePurpose, keepId: number | null, now: Date): Promise<void> {
    await tx.emailCode.updateMany({
      where: { email, purpose, consumedAt: null, ...(keepId === null ? {} : { id: { not: keepId } }) },
      data: { consumedAt: now, ...FORGET_PENDING },
    });
  }

  private nonceMatches(row: EmailCode, nonce: string | null): boolean {
    if (row.purpose !== 'REGISTER') return true;
    return row.nonceHash !== null && nonce !== null && this.sameHash(row.nonceHash, this.nonceHash(nonce));
  }

  private codeHash(email: string, purpose: EmailCodePurpose, code: string): string {
    return createHmac('sha256', this.key).update(`code:${purpose}:${email}:${code}`).digest('hex');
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
