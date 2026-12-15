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
    try {
      const payload = await this.jwt.verifyAsync<{ sub?: unknown }>(token);
      if (typeof payload.sub !== 'number' || !Number.isInteger(payload.sub)) throw new Error('bad sub');
      id = payload.sub;
    } catch {
      throw authError('UNAUTHENTICATED');
    }
    const user = await this.prisma.user.findUnique({ where: { id }, include: { masterProfile: true } });
    if (!user) throw authError('UNAUTHENTICATED');
    req.user = toSessionUser(user);
    return true;
  }
}
