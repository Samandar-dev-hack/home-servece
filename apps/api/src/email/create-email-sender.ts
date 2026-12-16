import { ConsoleEmailSender } from './console-email-sender';
import { EmailSender } from './email-sender';
import { ResendEmailSender } from './resend-email-sender';

export function createEmailSender(env: NodeJS.ProcessEnv = process.env): EmailSender {
  const provider = env.EMAIL_PROVIDER || 'console';
  if (provider === 'console') return new ConsoleEmailSender(env);
  if (provider === 'resend') {
    const { RESEND_API_KEY, EMAIL_FROM } = env;
    if (!RESEND_API_KEY || !EMAIL_FROM) {
      throw new Error("EMAIL_PROVIDER=resend uchun RESEND_API_KEY va EMAIL_FROM to'ldirilishi shart");
    }
    return new ResendEmailSender({ apiKey: RESEND_API_KEY, from: EMAIL_FROM });
  }
  throw new Error("EMAIL_PROVIDER noto'g'ri: console yoki resend bo'lsin");
}
