import request from 'supertest';
import { normalizePhone } from '../../src/auth/phone';
import { SmsSender } from '../../src/sms/sms-sender';

export type SentSms = { phone: string; text: string };

export class FakeSms extends SmsSender {
  readonly sent: SentSms[] = [];
  readonly tried: SentSms[] = [];
  failing = false;

  async send(phone: string, text: string): Promise<void> {
    this.tried.push({ phone, text });
    if (this.failing) throw new Error(`fake provider refused: ${text}`);
    this.sent.push({ phone, text });
  }

  to(phone: string): SentSms[] {
    return this.sent.filter((sms) => sms.phone === phone);
  }

  lastCode(phone: string): string {
    return codeOf(this.to(phone).at(-1), phone);
  }

  lastTriedCode(phone: string): string {
    return codeOf(this.tried.filter((sms) => sms.phone === phone).at(-1), phone);
  }

  reset(): void {
    this.sent.length = 0;
    this.tried.length = 0;
    this.failing = false;
  }
}

function codeOf(sms: SentSms | undefined, phone: string): string {
  const match = sms?.text.match(/\b(\d{6})\b/);
  if (!match) throw new Error(`no code was sent to ${phone}`);
  return match[1];
}

export function cookieFrom(res: request.Response, name: string): string {
  const raw = res.headers['set-cookie'];
  const all: string[] = Array.isArray(raw) ? raw : typeof raw === 'string' ? [raw] : [];
  const found = all.find((cookie) => cookie.startsWith(`${name}=`));
  return found ? found.split(';')[0] : '';
}

export function setCookieFor(res: request.Response, name: string): string | undefined {
  const raw = res.headers['set-cookie'];
  const all: string[] = Array.isArray(raw) ? raw : typeof raw === 'string' ? [raw] : [];
  return all.find((cookie) => cookie.startsWith(`${name}=`));
}

type Client = { post(url: string): request.Test };

export type RegisterBody = { phone: string; password: string; fullName: string; role: string };

export async function registerUser(client: Client, sms: FakeSms, body: RegisterBody): Promise<request.Response> {
  const start = await client.post('/api/auth/register/start').send(body);
  if (start.status !== 202) throw new Error(`register/start answered ${start.status}: ${JSON.stringify(start.body)}`);
  const phone = normalizePhone(body.phone);
  if (phone === null) throw new Error(`bad phone ${body.phone}`);
  return client
    .post('/api/auth/register/verify')
    .set('Cookie', cookieFrom(start, 'hs_reg'))
    .send({ phone: body.phone, code: sms.lastCode(phone) });
}

export function otherCode(code: string): string {
  return code === '000000' ? '111111' : '000000';
}
