import request from 'supertest';
import { normalizeEmail } from '../../src/auth/email';
import { EmailSender } from '../../src/email/email-sender';

export type SentEmail = { to: string; subject: string; text: string };

export class FakeEmail extends EmailSender {
  readonly sent: SentEmail[] = [];
  readonly tried: SentEmail[] = [];
  failing = false;

  async send(to: string, subject: string, text: string): Promise<void> {
    this.tried.push({ to, subject, text });
    if (this.failing) throw new Error(`fake provider refused: ${text}`);
    this.sent.push({ to, subject, text });
  }

  to(email: string): SentEmail[] {
    return this.sent.filter((mail) => mail.to === email);
  }

  lastCode(email: string): string {
    return codeOf(this.to(email).at(-1), email);
  }

  lastTriedCode(email: string): string {
    return codeOf(this.tried.filter((mail) => mail.to === email).at(-1), email);
  }

  reset(): void {
    this.sent.length = 0;
    this.tried.length = 0;
    this.failing = false;
  }
}

function codeOf(mail: SentEmail | undefined, email: string): string {
  const match = mail?.text.match(/\b(\d{6})\b/);
  if (!match) throw new Error(`no code was sent to ${email}`);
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

export type RegisterBody = { email: string; phone: string; password: string; fullName: string; role: string };

export async function registerUser(client: Client, mail: FakeEmail, body: RegisterBody): Promise<request.Response> {
  const start = await client.post('/api/auth/register/start').send(body);
  if (start.status !== 202) throw new Error(`register/start answered ${start.status}: ${JSON.stringify(start.body)}`);
  const email = normalizeEmail(body.email);
  if (email === null) throw new Error(`bad email ${body.email}`);
  return client
    .post('/api/auth/register/verify')
    .set('Cookie', cookieFrom(start, 'hs_reg'))
    .send({ email: body.email, code: mail.lastCode(email) });
}

export function otherCode(code: string): string {
  return code === '000000' ? '111111' : '000000';
}
