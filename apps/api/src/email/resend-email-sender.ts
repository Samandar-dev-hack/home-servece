import { EmailSender } from './email-sender';

export const RESEND_URL = 'https://api.resend.com/emails';
const TIMEOUT_MS = 10_000;

export type ResendOptions = { apiKey: string; from: string; fetch?: typeof fetch };

function accepted(payload: unknown): boolean {
  if (typeof payload !== 'object' || payload === null || !('id' in payload)) return false;
  return typeof payload.id === 'string' && payload.id !== '';
}

async function drain(response: Response): Promise<void> {
  await response.arrayBuffer().catch(() => undefined);
}

export class ResendEmailSender extends EmailSender {
  private readonly fetch: typeof fetch;

  constructor(private readonly options: ResendOptions) {
    super();
    this.fetch = options.fetch ?? ((input, init) => fetch(input, init));
  }

  async send(to: string, subject: string, text: string): Promise<void> {
    let response: Response;
    try {
      response = await this.fetch(RESEND_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.options.apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: this.options.from, to: [to], subject, text }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      const name = error instanceof Error ? error.name : 'Error';
      throw new Error(`Resend bilan bog'lanib bo'lmadi (${name})`);
    }
    if (!response.ok) {
      await drain(response);
      throw new Error(`Resend xatni qabul qilmadi: HTTP ${response.status}`);
    }
    if (!accepted(await response.json().catch(() => null))) {
      throw new Error("Resend javobida xat raqami yo'q");
    }
  }
}
