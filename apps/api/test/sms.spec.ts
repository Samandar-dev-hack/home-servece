import { createApp } from '../src/app.factory';
import { ConsoleSmsSender } from '../src/sms/console-sms-sender';
import { createSmsSender } from '../src/sms/create-sms-sender';
import { EskizSmsSender } from '../src/sms/eskiz-sms-sender';

const BASE = 'https://notify.eskiz.uz/api';
const TEXT = 'Home Service tasdiqlash kodi: 123456. Kodni hech kimga aytmang.';

type Call = { url: string; method?: string; headers: Record<string, string>; body: Record<string, string> };

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function fakeFetch(responses: Array<Response | Error>) {
  const calls: Call[] = [];
  const fn = jest.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const headers = Object.fromEntries(new Headers(init?.headers).entries());
    const body = Object.fromEntries(new URLSearchParams(String(init?.body ?? '')).entries());
    calls.push({ url: String(input), method: init?.method, headers, body });
    const next = responses.shift();
    if (!next) throw new Error('unexpected fetch');
    if (next instanceof Error) throw next;
    return next;
  });
  return { fn: fn as unknown as typeof fetch, calls };
}

const login = (token: string) => json(200, { message: 'token_generated', data: { token }, token_type: 'bearer' });
const sent = () => json(200, { id: 'abc', message: 'Waiting for SMS provider', status: 'waiting' });

function eskiz(fetchFn: typeof fetch) {
  return new EskizSmsSender({ email: 'me@example.uz', password: 'eskiz-parol', from: '4546', fetch: fetchFn });
}

describe('EskizSmsSender', () => {
  it('logs in, then sends the text to the number without a plus', async () => {
    const { fn, calls } = fakeFetch([login('tok-1'), sent()]);
    await eskiz(fn).send('+998901234567', TEXT);
    expect(calls).toHaveLength(2);
    expect(calls[0]).toMatchObject({ url: `${BASE}/auth/login`, method: 'POST', body: { email: 'me@example.uz', password: 'eskiz-parol' } });
    expect(calls[0].headers.authorization).toBeUndefined();
    expect(calls[1]).toMatchObject({
      url: `${BASE}/message/sms/send`,
      method: 'POST',
      headers: { authorization: 'Bearer tok-1' },
      body: { mobile_phone: '998901234567', message: TEXT, from: '4546' },
    });
  });

  it('keeps the token between messages', async () => {
    const { fn, calls } = fakeFetch([login('tok-1'), sent(), sent()]);
    const sender = eskiz(fn);
    await sender.send('+998901234567', TEXT);
    await sender.send('+998907654321', TEXT);
    expect(calls.map((c) => c.url)).toEqual([`${BASE}/auth/login`, `${BASE}/message/sms/send`, `${BASE}/message/sms/send`]);
    expect(calls[2].headers.authorization).toBe('Bearer tok-1');
  });

  it('logs in again once when the token is rejected with 401', async () => {
    const { fn, calls } = fakeFetch([login('tok-1'), json(401, { message: 'Expired' }), login('tok-2'), sent()]);
    await eskiz(fn).send('+998901234567', TEXT);
    expect(calls.map((c) => c.url)).toEqual([
      `${BASE}/auth/login`,
      `${BASE}/message/sms/send`,
      `${BASE}/auth/login`,
      `${BASE}/message/sms/send`,
    ]);
    expect(calls[3].headers.authorization).toBe('Bearer tok-2');
  });

  it('does not drop a token that another send has already renewed', async () => {
    const { fn, calls } = fakeFetch([login('tok-1'), json(401, {}), json(401, {}), login('tok-2'), sent(), sent()]);
    const sender = eskiz(fn);
    await Promise.all([sender.send('+998901234567', TEXT), sender.send('+998907654321', TEXT)]);
    expect(calls.filter((c) => c.url === `${BASE}/auth/login`)).toHaveLength(2);
    expect(calls.slice(4).map((c) => c.headers.authorization)).toEqual(['Bearer tok-2', 'Bearer tok-2']);
  });

  it.each([
    ['an error status', { status: 'error', message: 'Invalid number' }],
    ['no message id', { message: 'Waiting for SMS provider', status: 'waiting' }],
    ['an empty body', {}],
  ])('treats a 2xx answer with %s as a failure', async (_name, body) => {
    const { fn } = fakeFetch([login('tok-1'), json(200, body)]);
    await expect(eskiz(fn).send('+998901234567', TEXT)).rejects.toThrow();
  });

  it('gives up after the second 401', async () => {
    const { fn, calls } = fakeFetch([login('tok-1'), json(401, {}), login('tok-2'), json(401, {})]);
    await expect(eskiz(fn).send('+998901234567', TEXT)).rejects.toThrow();
    expect(calls).toHaveLength(4);
  });

  it.each([
    ['a failed login', [json(401, { message: 'Invalid credentials' })]],
    ['a login without a token', [json(200, { message: 'ok' })]],
    ['a failed send', [login('tok-1'), json(500, { message: 'error' })]],
    ['a network error', [login('tok-1'), new Error('ECONNRESET')]],
  ])('rejects on %s without repeating the text', async (_name, responses) => {
    const { fn } = fakeFetch(responses);
    const error: unknown = await eskiz(fn).send('+998901234567', TEXT).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).not.toContain('123456');
  });

  it('logs in afresh after a failed login', async () => {
    const { fn, calls } = fakeFetch([new Error('ECONNRESET'), login('tok-1'), sent()]);
    const sender = eskiz(fn);
    await expect(sender.send('+998901234567', TEXT)).rejects.toThrow();
    await sender.send('+998901234567', TEXT);
    expect(calls[2].headers.authorization).toBe('Bearer tok-1');
  });
});

describe('ConsoleSmsSender', () => {
  it('prints the text in the server window', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      await new ConsoleSmsSender({ NODE_ENV: 'development' }).send('+998901234567', TEXT);
      expect(log).toHaveBeenCalledWith(`SMS → +998901234567 : ${TEXT}`);
    } finally {
      log.mockRestore();
    }
  });

  it('refuses to work in production', () => {
    expect(() => new ConsoleSmsSender({ NODE_ENV: 'production' })).toThrow(/production/);
  });
});

describe('createSmsSender', () => {
  const eskizEnv = { SMS_PROVIDER: 'eskiz', ESKIZ_EMAIL: 'me@example.uz', ESKIZ_PASSWORD: 'eskiz-parol' };

  it('uses the console sender for console or no setting outside production', () => {
    expect(createSmsSender({ SMS_PROVIDER: 'console' })).toBeInstanceOf(ConsoleSmsSender);
    expect(createSmsSender({})).toBeInstanceOf(ConsoleSmsSender);
  });

  it('uses Eskiz when asked, in production too', () => {
    expect(createSmsSender(eskizEnv)).toBeInstanceOf(EskizSmsSender);
    expect(createSmsSender({ ...eskizEnv, NODE_ENV: 'production', ESKIZ_FROM: 'HomeSvc' })).toBeInstanceOf(EskizSmsSender);
  });

  it.each([
    ['console in production', { SMS_PROVIDER: 'console', NODE_ENV: 'production' }],
    ['no setting in production', { NODE_ENV: 'production' }],
    ['Eskiz without an email', { ...eskizEnv, ESKIZ_EMAIL: '' }],
    ['Eskiz without a password', { ...eskizEnv, ESKIZ_PASSWORD: undefined }],
    ['an unknown provider', { SMS_PROVIDER: 'pigeon' }],
  ])('refuses %s', (_name, env) => {
    expect(() => createSmsSender(env)).toThrow(/SMS/);
  });

  it('stops the app in production with the console sender', async () => {
    const previous = { NODE_ENV: process.env.NODE_ENV, SMS_PROVIDER: process.env.SMS_PROVIDER };
    process.env.NODE_ENV = 'production';
    process.env.SMS_PROVIDER = 'console';
    try {
      await expect(createApp()).rejects.toThrow(/SMS/);
    } finally {
      process.env.NODE_ENV = previous.NODE_ENV;
      if (previous.SMS_PROVIDER === undefined) delete process.env.SMS_PROVIDER;
      else process.env.SMS_PROVIDER = previous.SMS_PROVIDER;
    }
  });
});
