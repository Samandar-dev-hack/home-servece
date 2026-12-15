import { SmsSender } from './sms-sender';

export const ESKIZ_BASE_URL = 'https://notify.eskiz.uz/api';
const TIMEOUT_MS = 10_000;

export type EskizOptions = { email: string; password: string; from: string; fetch?: typeof fetch };

function tokenOf(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null || !('data' in payload)) return null;
  const data = payload.data;
  if (typeof data !== 'object' || data === null || !('token' in data)) return null;
  return typeof data.token === 'string' && data.token !== '' ? data.token : null;
}

function accepted(payload: unknown): boolean {
  if (typeof payload !== 'object' || payload === null || !('id' in payload)) return false;
  const { id } = payload;
  const status = 'status' in payload && typeof payload.status === 'string' ? payload.status.toLowerCase() : '';
  const hasId = (typeof id === 'string' && id !== '') || typeof id === 'number';
  return hasId && !['error', 'fail', 'failed', 'rejected'].includes(status);
}

async function drain(response: Response): Promise<void> {
  await response.arrayBuffer().catch(() => undefined);
}

export class EskizSmsSender extends SmsSender {
  private readonly fetch: typeof fetch;
  private token: Promise<string> | null = null;

  constructor(private readonly options: EskizOptions) {
    super();
    this.fetch = options.fetch ?? ((input, init) => fetch(input, init));
  }

  async send(phone: string, text: string): Promise<void> {
    const fields = { mobile_phone: phone.replace(/^\+/, ''), message: text, from: this.options.from };
    const used = this.currentToken();
    let response = await this.post('/message/sms/send', fields, await used);
    if (response.status === 401) {
      await drain(response);
      if (this.token === used) this.token = null;
      response = await this.post('/message/sms/send', fields, await this.currentToken());
    }
    if (!response.ok) {
      await drain(response);
      throw new Error(`Eskiz SMS qabul qilmadi: HTTP ${response.status}`);
    }
    if (!accepted(await response.json().catch(() => null))) {
      throw new Error("Eskiz javobida xabar raqami yo'q yoki holati xato");
    }
  }

  private currentToken(): Promise<string> {
    if (this.token === null) {
      const pending = this.login();
      this.token = pending;
      pending.catch(() => {
        if (this.token === pending) this.token = null;
      });
    }
    return this.token;
  }

  private async login(): Promise<string> {
    const response = await this.post('/auth/login', { email: this.options.email, password: this.options.password });
    if (!response.ok) {
      await drain(response);
      throw new Error(`Eskiz kirishni rad etdi: HTTP ${response.status}`);
    }
    const token = tokenOf(await response.json().catch(() => null));
    if (token === null) throw new Error('Eskiz token bermadi');
    return token;
  }

  private post(path: string, fields: Record<string, string>, token?: string): Promise<Response> {
    return this.fetch(`${ESKIZ_BASE_URL}${path}`, {
      method: 'POST',
      headers: token === undefined ? {} : { Authorization: `Bearer ${token}` },
      body: new URLSearchParams(fields),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  }
}
