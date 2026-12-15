import { Body, Controller, Get, HttpCode, Post, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { parseLogin, parseRegister } from './auth.dto';
import { AuthGuard, SESSION_COOKIE } from './auth.guard';
import { AuthService } from './auth.service';
import { CurrentUser } from './current-user.decorator';
import { SessionUser } from './session-user';
import { AuthThrottlerGuard } from './throttle.guard';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
  };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @UseGuards(AuthThrottlerGuard)
  async register(@Body() body: unknown, @Res({ passthrough: true }) res: Response): Promise<{ user: SessionUser }> {
    const { user, token } = await this.auth.register(parseRegister(body));
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: WEEK_MS });
    return { user };
  }

  @Post('login')
  @HttpCode(200)
  @UseGuards(AuthThrottlerGuard)
  async login(@Body() body: unknown, @Res({ passthrough: true }) res: Response): Promise<{ user: SessionUser }> {
    const { user, token } = await this.auth.login(parseLogin(body));
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: WEEK_MS });
    return { user };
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
