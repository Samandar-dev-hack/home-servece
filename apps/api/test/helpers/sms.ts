import request from 'supertest';
import { normalizePhone } from '../../src/auth/phone';
import { SmsSender } from '../../src/sms/sms-sender';

export type SentSms = { phone: string; text: string };

export class FakeSms extends SmsSender {
  readonly sent: SentSms[] = [];
  failing = false;

  async send(phone: string, text: string): Promise<void> {
    if (this.failing) throw new Error('fake sms failure');
    this.sent.push({ phone, text });
  }

  to(phone: string): SentSms[] {
    return this.sent.filter((sms) => sms.phone === phone);
  }

  lastCode(phone: string): string {
    const last = this.to(phone).at(-1);
    const match = last?.text.match(/\b(\d{6})\b/);
    if (!match) throw new Error(`no code was sent to ${phone}`);
    return match[1];
  }

  reset(): void {
    this.sent.length = 0;
    this.failing = false;
  }
}

type Client = { post(url: string): request.Test };

export type RegisterBody = { phone: string; password: string; fullName: string; role: string };

export async function registerUser(client: Client, sms: FakeSms, body: RegisterBody): Promise<request.Response> {
  const start = await client.post('/api/auth/register/start').send(body);
  if (start.status !== 202) throw new Error(`register/start answered ${start.status}: ${JSON.stringify(start.body)}`);
  const phone = normalizePhone(body.phone);
  if (phone === null) throw new Error(`bad phone ${body.phone}`);
  return client.post('/api/auth/register/verify').send({ phone: body.phone, code: sms.lastCode(phone) });
}

export function otherCode(code: string): string {
  return code === '000000' ? '111111' : '000000';
}
