import { createApp } from '../src/app.factory';
import { ConsoleEmailSender } from '../src/email/console-email-sender';
import { createEmailSender } from '../src/email/create-email-sender';
import { ResendEmailSender } from '../src/email/resend-email-sender';

const URL_RESEND = 'https://api.resend.com/emails';
const API_KEY = 're_test_kalit_123';
const FROM = 'Home Service <kod@home-service.uz>';
const SUBJECT = 'Home Service tasdiqlash kodi';
const TEXT = 'Tasdiqlash kodingiz: 123456. Kod 5 daqiqa amal qiladi. Kodni hech kimga aytmang.';

type Call = { url: string; method?: string; headers: Record<string, string>; body: unknown };

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function fakeFetch(responses: Array<Response | Error>) {
  const calls: Call[] = [];
  const fn = jest.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const headers = Object.fromEntries(new Headers(init?.headers).entries());
    calls.push({ url: String(input), method: init?.method, headers, body: JSON.parse(String(init?.body ?? 'null')) });
    const next = responses.shift();
    if (!next) throw new Error('unexpected fetch');
    if (next instanceof Error) throw next;
    return next;
  });
  return { fn: fn as unknown as typeof fetch, calls };
}

function resend(fetchFn: typeof fetch) {
  return new ResendEmailSender({ apiKey: API_KEY, from: FROM, fetch: fetchFn });
}

describe('ResendEmailSender', () => {
  it('posts the mail as JSON with the key in the Authorization header', async () => {
    const { fn, calls } = fakeFetch([json(200, { id: 'e-1' })]);
    await resend(fn).send('ali@example.com', SUBJECT, TEXT);
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({
      url: URL_RESEND,
      method: 'POST',
      headers: { authorization: `Bearer ${API_KEY}`, 'content-type': 'application/json' },
    });
    expect(calls[0].body).toEqual({ from: FROM, to: ['ali@example.com'], subject: SUBJECT, text: TEXT });
  });

  it('accepts any 2xx answer that carries an id', async () => {
    const { fn } = fakeFetch([json(201, { id: 'e-2' })]);
    await expect(resend(fn).send('ali@example.com', SUBJECT, TEXT)).resolves.toBeUndefined();
  });

  it.each([
    ['a 2xx answer without an id', [json(200, { message: 'queued' })]],
    ['a 2xx answer with an empty id', [json(200, { id: '' })]],
    ['a 2xx answer that is not JSON', [new Response('ok', { status: 200 })]],
    ['an empty 2xx answer', [json(200, {})]],
    ['a rejected key', [json(401, { message: `API key ${API_KEY} is invalid` })]],
    ['a refused address', [json(422, { message: 'Invalid `to` field' })]],
    ['a rate limit', [json(429, { message: 'Too many requests' })]],
    ['a server error', [json(500, { message: 'error' })]],
    ['a network error', [new Error(`ECONNRESET ${API_KEY}`)]],
  ])('rejects on %s without repeating the text or the key', async (_name, responses) => {
    const { fn } = fakeFetch(responses);
    const error: unknown = await resend(fn).send('ali@example.com', SUBJECT, TEXT).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).not.toContain('123456');
    expect((error as Error).message).not.toContain(API_KEY);
  });
});

describe('ConsoleEmailSender', () => {
  it('prints one line with the address and the text in the server window', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      await new ConsoleEmailSender({ NODE_ENV: 'development' }).send('ali@example.com', SUBJECT, TEXT);
      expect(log).toHaveBeenCalledTimes(1);
      expect(log).toHaveBeenCalledWith(`EMAIL → ali@example.com : ${TEXT}`);
    } finally {
      log.mockRestore();
    }
  });

  it('refuses to work in production', () => {
    expect(() => new ConsoleEmailSender({ NODE_ENV: 'production' })).toThrow(/production/);
  });
});

describe('createEmailSender', () => {
  const resendEnv = { EMAIL_PROVIDER: 'resend', RESEND_API_KEY: API_KEY, EMAIL_FROM: FROM };

  it('uses the console sender for console or no setting outside production', () => {
    expect(createEmailSender({ EMAIL_PROVIDER: 'console' })).toBeInstanceOf(ConsoleEmailSender);
    expect(createEmailSender({})).toBeInstanceOf(ConsoleEmailSender);
  });

  it('uses Resend when asked, in production too', () => {
    expect(createEmailSender(resendEnv)).toBeInstanceOf(ResendEmailSender);
    expect(createEmailSender({ ...resendEnv, NODE_ENV: 'production' })).toBeInstanceOf(ResendEmailSender);
  });

  it.each([
    ['console in production', { EMAIL_PROVIDER: 'console', NODE_ENV: 'production' }],
    ['no setting in production', { NODE_ENV: 'production' }],
    ['Resend without a key', { ...resendEnv, RESEND_API_KEY: '' }],
    ['Resend without a sender address', { ...resendEnv, EMAIL_FROM: undefined }],
    ['an unknown provider', { EMAIL_PROVIDER: 'pigeon' }],
    ['the old SMS provider', { EMAIL_PROVIDER: 'eskiz' }],
  ])('refuses %s', (_name, env) => {
    expect(() => createEmailSender(env)).toThrow(/EMAIL/);
  });

  it('stops the app in production with the console sender', async () => {
    const previous = { NODE_ENV: process.env.NODE_ENV, EMAIL_PROVIDER: process.env.EMAIL_PROVIDER };
    process.env.NODE_ENV = 'production';
    process.env.EMAIL_PROVIDER = 'console';
    try {
      await expect(createApp()).rejects.toThrow(/EMAIL/);
    } finally {
      process.env.NODE_ENV = previous.NODE_ENV;
      if (previous.EMAIL_PROVIDER === undefined) delete process.env.EMAIL_PROVIDER;
      else process.env.EMAIL_PROVIDER = previous.EMAIL_PROVIDER;
    }
  });
});
