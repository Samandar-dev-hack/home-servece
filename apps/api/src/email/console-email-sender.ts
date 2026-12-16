import { EmailSender } from './email-sender';

export class ConsoleEmailSender extends EmailSender {
  constructor(env: NodeJS.ProcessEnv = process.env) {
    super();
    if (env.NODE_ENV === 'production') {
      throw new Error("Konsol email yuboruvchisi production (NODE_ENV=production) da ishlamaydi: EMAIL_PROVIDER=resend qo'ying");
    }
  }

  async send(to: string, _subject: string, text: string): Promise<void> {
    console.log(`EMAIL → ${to} : ${text}`);
  }
}
