import { DynamicModule, Module } from '@nestjs/common';
import { SmsSender } from './sms-sender';

@Module({})
export class SmsModule {
  static register(sender: SmsSender): DynamicModule {
    return { module: SmsModule, global: true, providers: [{ provide: SmsSender, useValue: sender }], exports: [SmsSender] };
  }
}
