import { Injectable, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma, User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { SmsSender } from '../sms/sms-sender';
import { CodeInput, LoginInput, MAX_PASSWORD_BYTES, PhoneInput, RegisterInput, ResetInput } from './auth.dto';
import { authError } from './auth.errors';
import { CODE_TTL_SECONDS, PhoneCodeService, RESEND_SECONDS, smsText } from './phone-code.service';
import { SessionUser, toSessionUser } from './session-user';

export type CodeSent = { expiresIn: number; resendIn: number };
export type Session = { user: SessionUser; token: string };
export type RegistrationStarted = { sent: CodeSent; nonce: string };

const CODE_SENT: CodeSent = { expiresIn: CODE_TTL_SECONDS, resendIn: RESEND_SECONDS };

function failureText(error: unknown, code: string): string {
  const message = error instanceof Error ? error.message : "noma'lum xato";
  return message.split(code).join('******');
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly cost: number;
  private readonly dummyHash: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly codes: PhoneCodeService,
    private readonly sms: SmsSender,
  ) {
    this.cost = Number.parseInt(process.env.BCRYPT_COST ?? '12', 10);
    this.dummyHash = bcrypt.hashSync(randomUUID(), this.cost);
  }

  async registerStart(input: RegisterInput): Promise<RegistrationStarted> {
    const taken = await this.prisma.user.findUnique({ where: { phone: input.phone }, select: { id: true } });
    if (taken) throw authError('PHONE_TAKEN');
    await this.codes.assertCanIssue(input.phone);
    const passwordHash = await bcrypt.hash(input.password, this.cost);
    const nonce = randomBytes(32).toString('base64url');
    const { id, code } = await this.codes.issue(input.phone, 'REGISTER', {
      activate: false,
      nonce,
      pending: { fullName: input.fullName, role: input.role, passwordHash },
    });
    try {
      await this.sms.send(input.phone, smsText(code));
    } catch (error) {
      await this.codes.markFailed(id);
      this.logger.error(`SMS yuborilmadi (ro'yxatdan o'tish): ${failureText(error, code)}`);
      throw authError('SMS_FAILED');
    }
    await this.codes.activate(id, input.phone, 'REGISTER');
    return { sent: CODE_SENT, nonce };
  }

  async registerVerify(input: CodeInput, nonce: string | null): Promise<Session> {
    const row = await this.codes.check(input.phone, 'REGISTER', input.code, nonce);
    const { fullName, role, passwordHash } = row;
    if (!fullName || !passwordHash || (role !== 'CUSTOMER' && role !== 'MASTER')) throw authError('CODE_EXPIRED');
    try {
      const created = await this.prisma.$transaction(async (tx) => {
        await this.codes.consume(tx, row);
        return tx.user.create({
          data: {
            phone: row.phone,
            passwordHash,
            fullName,
            role,
            ...(role === 'MASTER' ? { masterProfile: { create: {} } } : {}),
          },
          include: { masterProfile: true },
        });
      });
      return { user: toSessionUser(created), token: await this.sign(created) };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw authError('PHONE_TAKEN');
      throw error;
    }
  }

  async passwordStart(input: PhoneInput): Promise<CodeSent> {
    const user = await this.prisma.user.findUnique({ where: { phone: input.phone }, select: { id: true } });
    const { code } = await this.codes.issue(input.phone, 'RESET_PASSWORD', { activate: true });
    if (user) {
      Promise.resolve()
        .then(() => this.sms.send(input.phone, smsText(code)))
        .catch((error: unknown) => {
          this.logger.error(`SMS yuborilmadi (parolni tiklash): ${failureText(error, code)}`);
        });
    }
    return CODE_SENT;
  }

  async passwordReset(input: ResetInput): Promise<Session> {
    const row = await this.codes.check(input.phone, 'RESET_PASSWORD', input.code);
    const passwordHash = await bcrypt.hash(input.password, this.cost);
    const updated = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { phone: row.phone }, select: { id: true } });
      if (!user) throw authError('CODE_INVALID');
      await this.codes.consume(tx, row);
      return tx.user.update({
        where: { id: user.id },
        data: { passwordHash, sessionVersion: { increment: 1 } },
        include: { masterProfile: true },
      });
    });
    return { user: toSessionUser(updated), token: await this.sign(updated) };
  }

  async login(input: LoginInput): Promise<Session> {
    const found = input.phone
      ? await this.prisma.user.findUnique({ where: { phone: input.phone }, include: { masterProfile: true } })
      : null;
    const password = input.password ?? '';
    const matches = await bcrypt.compare(password, found?.passwordHash ?? this.dummyHash);
    const withinLimit = Buffer.byteLength(password, 'utf8') <= MAX_PASSWORD_BYTES;
    if (!found || !matches || !withinLimit || input.password === null) throw authError('BAD_CREDENTIALS');
    return { user: toSessionUser(found), token: await this.sign(found) };
  }

  private sign(user: Pick<User, 'id' | 'role' | 'sessionVersion'>): Promise<string> {
    return this.jwt.signAsync({ sub: user.id, role: user.role, sv: user.sessionVersion });
  }
}
