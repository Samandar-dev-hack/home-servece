import { DynamicModule, Module } from '@nestjs/common';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { EmailSender } from './email/email-sender';
import { EmailModule } from './email/email.module';

export type AppModuleOptions = { emailSender: EmailSender };

@Module({ controllers: [HealthController] })
export class AppModule {
  static create(options: AppModuleOptions): DynamicModule {
    return { module: AppModule, imports: [PrismaModule, EmailModule.register(options.emailSender), AuthModule, AdminModule] };
  }
}
