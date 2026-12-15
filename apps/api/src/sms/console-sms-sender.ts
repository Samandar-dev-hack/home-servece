import { SmsSender } from './sms-sender';

export class ConsoleSmsSender extends SmsSender {
  constructor(env: NodeJS.ProcessEnv = process.env) {
    super();
    if (env.NODE_ENV === 'production') {
      throw new Error("Konsol SMS yuboruvchisi production (NODE_ENV=production) da ishlamaydi: SMS_PROVIDER=eskiz qo'ying");
    }
  }

  async send(phone: string, text: string): Promise<void> {
    console.log(`SMS → ${phone} : ${text}`);
  }
}
