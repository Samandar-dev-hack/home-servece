import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { PhoneCodeService } from './phone-code.service';
import { AuthThrottlerGuard } from './throttle.guard';

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: process.env.JWT_SECRET,
        signOptions: { algorithm: 'HS256', expiresIn: '7d' },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
    ThrottlerModule.forRootAsync({
      useFactory: () => ({
        throttlers: [{ ttl: 60_000, limit: Number.parseInt(process.env.THROTTLE_LIMIT ?? '5', 10) }],
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, PhoneCodeService, AuthGuard, AuthThrottlerGuard],
  exports: [AuthGuard, JwtModule],
})
export class AuthModule {}
