import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { parseCode, parseLogin, parsePhone, parseRegister, parseReset } from './auth.dto';
import { AuthGuard, SESSION_COOKIE } from './auth.guard';
import { AuthService, CodeSent, Session } from './auth.service';
import { CurrentUser } from './current-user.decorator';
import { SessionUser } from './session-user';
import { AuthThrottlerGuard } from './throttle.guard';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const REGISTRATION_COOKIE = 'hs_reg';
const REGISTRATION_MS = 10 * 60 * 1000;
const NONCE_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
  };
}

function registrationCookieOptions() {
  return { ...cookieOptions(), path: '/api/auth/register' };
}

function registrationNonce(req: Request): string | null {
  const value: unknown = req.cookies?.[REGISTRATION_COOKIE];
  return typeof value === 'string' && NONCE_PATTERN.test(value) ? value : null;
}

function openSession(res: Response, { user, token }: Session): { user: SessionUser } {
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: WEEK_MS });
  return { user };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register/start')
  @HttpCode(202)
  @UseGuards(AuthThrottlerGuard)
  async registerStart(@Body() body: unknown, @Res({ passthrough: true }) res: Response): Promise<CodeSent> {
    const { sent, nonce } = await this.auth.registerStart(parseRegister(body));
    res.cookie(REGISTRATION_COOKIE, nonce, { ...registrationCookieOptions(), maxAge: REGISTRATION_MS });
    return sent;
  }

  @Post('register/verify')
  @UseGuards(AuthThrottlerGuard)
  async registerVerify(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: SessionUser }> {
    const session = await this.auth.registerVerify(parseCode(body), registrationNonce(req));
    const reply = openSession(res, session);
    res.clearCookie(REGISTRATION_COOKIE, registrationCookieOptions());
    return reply;
  }

  @Post('password/start')
  @HttpCode(202)
  @UseGuards(AuthThrottlerGuard)
  passwordStart(@Body() body: unknown): Promise<CodeSent> {
    return this.auth.passwordStart(parsePhone(body));
  }

  @Post('password/reset')
  @HttpCode(200)
  @UseGuards(AuthThrottlerGuard)
  async passwordReset(@Body() body: unknown, @Res({ passthrough: true }) res: Response): Promise<{ user: SessionUser }> {
    return openSession(res, await this.auth.passwordReset(parseReset(body)));
  }

  @Post('login')
  @HttpCode(200)
  @UseGuards(AuthThrottlerGuard)
  async login(@Body() body: unknown, @Res({ passthrough: true }) res: Response): Promise<{ user: SessionUser }> {
    return openSession(res, await this.auth.login(parseLogin(body)));
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response): void {
    res.clearCookie(SESSION_COOKIE, cookieOptions());
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: SessionUser): { user: SessionUser } {
    return { user };
  }
}
