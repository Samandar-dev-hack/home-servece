import { DynamicModule, Module } from '@nestjs/common';
import { EmailSender } from './email-sender';

@Module({})
export class EmailModule {
  static register(sender: EmailSender): DynamicModule {
    return { module: EmailModule, global: true, providers: [{ provide: EmailSender, useValue: sender }], exports: [EmailSender] };
  }
}
