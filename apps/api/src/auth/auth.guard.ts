import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { authError } from './auth.errors';
import { toSessionUser } from './session-user';

export const SESSION_COOKIE = 'hs_session';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const token: unknown = req.cookies?.[SESSION_COOKIE];
    if (typeof token !== 'string' || token === '') throw authError('UNAUTHENTICATED');
    let id: number;
    let sessionVersion: number;
    try {
      const payload = await this.jwt.verifyAsync<{ sub?: unknown; sv?: unknown }>(token);
      if (typeof payload.sub !== 'number' || !Number.isInteger(payload.sub)) throw new Error('bad sub');
      if (typeof payload.sv !== 'number' || !Number.isInteger(payload.sv)) throw new Error('bad sv');
      id = payload.sub;
      sessionVersion = payload.sv;
    } catch {
      throw authError('UNAUTHENTICATED');
    }
    const user = await this.prisma.user.findUnique({ where: { id }, include: { masterProfile: true } });
    if (!user || user.sessionVersion !== sessionVersion) throw authError('UNAUTHENTICATED');
    req.user = toSessionUser(user);
    return true;
  }
}
