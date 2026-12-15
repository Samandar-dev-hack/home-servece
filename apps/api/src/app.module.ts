import { DynamicModule, Module } from '@nestjs/common';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { SmsSender } from './sms/sms-sender';
import { SmsModule } from './sms/sms.module';

export type AppModuleOptions = { smsSender: SmsSender };

@Module({ controllers: [HealthController] })
export class AppModule {
  static create(options: AppModuleOptions): DynamicModule {
    return { module: AppModule, imports: [PrismaModule, SmsModule.register(options.smsSender), AuthModule, AdminModule] };
  }
}
