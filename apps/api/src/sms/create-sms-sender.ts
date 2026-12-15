import { ConsoleSmsSender } from './console-sms-sender';
import { EskizSmsSender } from './eskiz-sms-sender';
import { SmsSender } from './sms-sender';

const DEFAULT_ESKIZ_FROM = '4546';

export function createSmsSender(env: NodeJS.ProcessEnv = process.env): SmsSender {
  const provider = env.SMS_PROVIDER || 'console';
  if (provider === 'console') return new ConsoleSmsSender(env);
  if (provider === 'eskiz') {
    const { ESKIZ_EMAIL, ESKIZ_PASSWORD } = env;
    if (!ESKIZ_EMAIL || !ESKIZ_PASSWORD) {
      throw new Error("SMS_PROVIDER=eskiz uchun ESKIZ_EMAIL va ESKIZ_PASSWORD to'ldirilishi shart");
    }
    return new EskizSmsSender({ email: ESKIZ_EMAIL, password: ESKIZ_PASSWORD, from: env.ESKIZ_FROM || DEFAULT_ESKIZ_FROM });
  }
  throw new Error("SMS_PROVIDER noto'g'ri: console yoki eskiz bo'lsin");
}
