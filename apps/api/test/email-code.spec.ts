import { INestApplication, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app.factory';
import { ageCodes, resetDb } from './helpers/db';
import { FakeEmail, cookieFrom, otherCode, registerUser, setCookieFor } from './helpers/email';

const EMAIL = 'ali@example.com';
const OTHER = 'nobody@example.com';
const THIRD = 'vali@example.com';
const PHONE = '+998901234567';
const DAY = 24 * 60 * 60;
const valid = { email: EMAIL, phone: '90 123 45 67', password: 'parol12345', fullName: 'Ali Valiyev', role: 'CUSTOMER' };
const STARTED = { expiresIn: 300, resendIn: 60 };
const SUBJECT = 'Home Service tasdiqlash kodi';
const FORGOTTEN = { fullName: null, role: null, passwordHash: null, phone: null, nonceHash: null };
const CODE_INVALID = { code: 'CODE_INVALID', message: "Kod noto'g'ri" };
const CODE_EXPIRED = { code: 'CODE_EXPIRED', message: "Kod muddati tugadi. Yangi kod so'rang" };
const CODE_ATTEMPTS = { code: 'CODE_ATTEMPTS', message: "Urinishlar tugadi. Yangi kod so'rang" };
const EMAIL_LIMIT = { code: 'EMAIL_LIMIT', message: "Juda ko'p xat so'raldi. 10 daqiqadan keyin urinib ko'ring" };
const EMAIL_FAILED = { code: 'EMAIL_FAILED', message: "Xat yuborib bo'lmadi. Birozdan keyin qayta urinib ko'ring" };
const EMAIL_DAILY_LIMIT = {
  code: 'EMAIL_DAILY_LIMIT',
  message: "Bugun bu emailga juda ko'p xat yuborildi. Ertaga qayta urinib ko'ring",
};
const EMAIL_UNAVAILABLE = { code: 'EMAIL_UNAVAILABLE', message: "Xat xizmati vaqtincha ishlamayapti. Keyinroq urinib ko'ring" };
const RESEND_WAIT_MESSAGE = "Yangi kodni biroz keyin so'rang";

describe('email codes', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;
  let regCookie = '';
  const prisma = new PrismaClient();
  const mail = new FakeEmail();

  beforeAll(async () => {
    app = await createApp({ emailSender: mail });
    await app.init();
    server = app.getHttpServer();
  });

  beforeEach(async () => {
    await resetDb(prisma);
    mail.reset();
    regCookie = '';
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  const startRegister = async (body: object = valid) => {
    const res = await request(server).post('/api/auth/register/start').send(body);
    const cookie = cookieFrom(res, 'hs_reg');
    if (cookie) regCookie = cookie;
    return res;
  };
  const verifyRegister = (code: string, email = valid.email, cookie = regCookie) =>
    request(server).post('/api/auth/register/verify').set('Cookie', cookie).send({ email, code });
  const startReset = (email: string) => request(server).post('/api/auth/password/start').send({ email });
  const reset = (email: string, code: string, password = 'yangi-parol-1') =>
    request(server).post('/api/auth/password/reset').send({ email, code, password });
  const createUser = (email = EMAIL) =>
    prisma.user.create({ data: { email, phone: PHONE, passwordHash: 'x', fullName: 'Ali Valiyev', role: 'CUSTOMER' } });

  describe('registration', () => {
    it('mails a 6-digit code with the agreed subject and text and opens no account yet', async () => {
      const res = await startRegister();
      expect(res.status).toBe(202);
      expect(res.body).toEqual(STARTED);
      expect(mail.sent).toHaveLength(1);
      expect(mail.sent[0].to).toBe(EMAIL);
      const code = mail.lastCode(EMAIL);
      expect(code).toMatch(/^\d{6}$/);
      expect(mail.sent[0].subject).toBe(SUBJECT);
      expect(mail.sent[0].text).toBe(
        `Tasdiqlash kodingiz: ${code}. Kod 5 daqiqa amal qiladi. Kodni hech kimga aytmang.`,
      );
      expect(await prisma.user.count()).toBe(0);
    });

    it('gives the starter a short-lived registration cookie', async () => {
      const res = await startRegister();
      const cookie = setCookieFor(res, 'hs_reg');
      expect(cookie).toBeDefined();
      const [pair, ...rest] = (cookie as string).split('; ');
      expect(pair).toMatch(/^hs_reg=[A-Za-z0-9_-]{43}$/);
      const attributes = rest.map((a) => a.toLowerCase()).filter((a) => !a.startsWith('expires='));
      expect(attributes.sort()).toEqual(['httponly', 'max-age=600', 'path=/api/auth/register', 'samesite=lax']);
    });

    it('marks the registration cookie Secure only in production', async () => {
      const previous = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      try {
        expect(setCookieFor(await startRegister(), 'hs_reg')).toMatch(/; Secure/i);
      } finally {
        process.env.NODE_ENV = previous;
      }
    });

    it('opens the account and a session when the code is right, and clears the registration cookie', async () => {
      const agent = request.agent(server);
      await agent.post('/api/auth/register/start').send({ ...valid, role: 'MASTER' });
      const res = await agent.post('/api/auth/register/verify').send({ email: ' ALI@Example.com', code: mail.lastCode(EMAIL) });
      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        user: { id: 1, email: EMAIL, phone: PHONE, fullName: 'Ali Valiyev', role: 'MASTER', masterStatus: 'PENDING' },
      });
      expect(res.headers['set-cookie'][0]).toMatch(/^hs_session=.+; .*HttpOnly/i);
      const cleared = setCookieFor(res, 'hs_reg');
      expect(cleared).toMatch(/^hs_reg=;/);
      expect(cleared).toMatch(/; Path=\/api\/auth\/register(;|$)/);
      expect(cleared).toMatch(/; Expires=Thu, 01 Jan 1970/);
      expect((await agent.get('/api/auth/me')).body.user.email).toBe(EMAIL);
      const login = await request(server).post('/api/auth/login').send({ email: EMAIL, password: valid.password });
      expect(login.status).toBe(200);
    });

    it('never keeps the code or the registration nonce in the clear and never returns the code', async () => {
      const res = await startRegister();
      const code = mail.lastCode(EMAIL);
      const nonce = regCookie.split('=')[1];
      expect(JSON.stringify(res.body)).not.toContain(code);
      const row = await prisma.emailCode.findFirstOrThrow();
      expect(row.codeHash).toMatch(/^[0-9a-f]{64}$/);
      expect(row.nonceHash).toMatch(/^[0-9a-f]{64}$/);
      expect(JSON.stringify(row)).not.toContain(code);
      expect(JSON.stringify(row)).not.toContain(nonce);
      const wrong = await verifyRegister(otherCode(code));
      expect(JSON.stringify(wrong.body)).not.toContain(code);
    });

    it('rejects a wrong code without opening an account', async () => {
      await startRegister();
      const res = await verifyRegister(otherCode(mail.lastCode(EMAIL)));
      expect(res.status).toBe(400);
      expect(res.body).toEqual(CODE_INVALID);
      expect(await prisma.user.count()).toBe(0);
    });

    it.each([['12345'], ['1234567'], ['abcdef'], [123456], [null]])('answers a malformed code %j with CODE_INVALID', async (code) => {
      await startRegister();
      const res = await request(server).post('/api/auth/register/verify').set('Cookie', regCookie).send({ email: valid.email, code });
      expect(res.status).toBe(400);
      expect(res.body).toEqual(CODE_INVALID);
    });

    it('answers a bad email on verify with EMAIL_INVALID', async () => {
      for (const email of ['ali', PHONE, '']) {
        const res = await verifyRegister('123456', email);
        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({ code: 'EMAIL_INVALID' });
      }
    });

    it('refuses the right code without the registration cookie and counts it as a wrong attempt', async () => {
      await startRegister();
      const code = mail.lastCode(EMAIL);
      for (const cookie of ['', 'hs_reg=', 'hs_reg=abc', `hs_reg=${'A'.repeat(43)}`]) {
        const res = await verifyRegister(code, valid.email, cookie);
        expect(res.status).toBe(400);
        expect(res.body).toEqual(CODE_INVALID);
      }
      expect((await prisma.emailCode.findFirstOrThrow()).attempts).toBe(4);
      expect(await prisma.user.count()).toBe(0);
      expect((await verifyRegister(code)).status).toBe(201);
    });

    it('does not let someone who restarts registration for the same email take it over', async () => {
      const victim = await startRegister();
      const victimCookie = cookieFrom(victim, 'hs_reg');
      await ageCodes(prisma, 61);
      const attacker = await request(server)
        .post('/api/auth/register/start')
        .send({ ...valid, password: 'buzgunchi-parol', fullName: 'Buzg`unchi', role: 'MASTER' });
      expect(attacker.status).toBe(202);
      const attackerCookie = cookieFrom(attacker, 'hs_reg');
      const latest = mail.lastCode(EMAIL);
      const byVictim = await verifyRegister(latest, valid.email, victimCookie);
      expect(byVictim.status).toBe(400);
      expect(byVictim.body).toEqual(CODE_INVALID);
      const byAttacker = await verifyRegister(otherCode(latest), valid.email, attackerCookie);
      expect(byAttacker.status).toBe(400);
      expect(byAttacker.body).toEqual(CODE_INVALID);
      expect(await prisma.user.count()).toBe(0);
      expect((await request(server).post('/api/auth/login').send({ email: EMAIL, password: 'buzgunchi-parol' })).status).toBe(401);
    });

    it('burns the code after 5 wrong attempts', async () => {
      await startRegister();
      const code = mail.lastCode(EMAIL);
      for (let i = 0; i < 4; i++) {
        const res = await verifyRegister(otherCode(code));
        expect(res.status).toBe(400);
        expect(res.body).toEqual(CODE_INVALID);
      }
      const fifth = await verifyRegister(otherCode(code));
      expect(fifth.status).toBe(429);
      expect(fifth.body).toEqual(CODE_ATTEMPTS);
      const right = await verifyRegister(code);
      expect(right.status).toBe(429);
      expect(right.body).toEqual(CODE_ATTEMPTS);
      expect(await prisma.user.count()).toBe(0);
    });

    it('accepts the right code on the 5th try after 4 wrong ones', async () => {
      await startRegister();
      const code = mail.lastCode(EMAIL);
      for (let i = 0; i < 4; i++) expect((await verifyRegister(otherCode(code))).body).toEqual(CODE_INVALID);
      expect((await verifyRegister(code)).status).toBe(201);
    });

    it('counts parallel wrong attempts without losing any', async () => {
      await startRegister();
      const code = mail.lastCode(EMAIL);
      const results = await Promise.all(Array.from({ length: 8 }, () => verifyRegister(otherCode(code))));
      expect(results.filter((r) => r.status === 400)).toHaveLength(4);
      expect(results.filter((r) => r.status === 429)).toHaveLength(4);
      expect((await verifyRegister(code)).body).toEqual(CODE_ATTEMPTS);
    });

    it('rejects an expired code and an email with no code', async () => {
      expect((await verifyRegister('123456')).body).toEqual(CODE_EXPIRED);
      await startRegister();
      await ageCodes(prisma, 301);
      const res = await verifyRegister(mail.lastCode(EMAIL));
      expect(res.status).toBe(400);
      expect(res.body).toEqual(CODE_EXPIRED);
      expect(await prisma.user.count()).toBe(0);
    });

    it('accepts a code just before it expires', async () => {
      await startRegister();
      await ageCodes(prisma, 290);
      expect((await verifyRegister(mail.lastCode(EMAIL))).status).toBe(201);
    });

    it('uses a code only once and forgets the pending data', async () => {
      await startRegister();
      const code = mail.lastCode(EMAIL);
      expect((await verifyRegister(code)).status).toBe(201);
      const again = await verifyRegister(code);
      expect(again.status).toBe(400);
      expect(again.body).toEqual(CODE_EXPIRED);
      expect(await prisma.user.count()).toBe(1);
      const row = await prisma.emailCode.findFirstOrThrow();
      expect(row).toMatchObject(FORGOTTEN);
      expect(row.consumedAt).not.toBeNull();
    });

    it('opens one account when the right code is sent twice at once', async () => {
      await startRegister();
      const code = mail.lastCode(EMAIL);
      const results = await Promise.all([verifyRegister(code), verifyRegister(code)]);
      expect(results.map((r) => r.status).sort()).toEqual([201, 400]);
      expect(await prisma.user.count()).toBe(1);
    });

    it('sends one code when start is sent several times at once', async () => {
      const results = await Promise.all(Array.from({ length: 4 }, () => startRegister()));
      expect(results.filter((r) => r.status === 202)).toHaveLength(1);
      expect(results.filter((r) => r.status === 429).map((r) => r.body.code)).toEqual(Array(3).fill('CODE_RESEND_WAIT'));
      expect(mail.sent).toHaveLength(1);
      expect(await prisma.emailCode.count()).toBe(1);
    });

    it('asks to wait before sending another code within 60 seconds', async () => {
      await startRegister();
      await ageCodes(prisma, 15);
      const res = await startRegister();
      expect(res.status).toBe(429);
      expect(res.body).toEqual({ code: 'CODE_RESEND_WAIT', message: RESEND_WAIT_MESSAGE, retryIn: expect.any(Number) });
      expect(res.body.retryIn).toBeGreaterThanOrEqual(44);
      expect(res.body.retryIn).toBeLessThanOrEqual(45);
      expect(mail.sent).toHaveLength(1);
      await ageCodes(prisma, 46);
      expect((await startRegister()).status).toBe(202);
      expect(mail.sent).toHaveLength(2);
    });

    it('checks the waits before hashing the password', async () => {
      await startRegister();
      const hash = jest.spyOn(bcrypt, 'hash');
      expect((await startRegister()).status).toBe(429);
      expect(hash).not.toHaveBeenCalled();
    });

    it('sends at most 3 codes to one email in 10 minutes', async () => {
      for (let i = 0; i < 3; i++) {
        expect((await startRegister()).status).toBe(202);
        await ageCodes(prisma, 61);
      }
      const res = await startRegister();
      expect(res.status).toBe(429);
      expect(res.body).toEqual(EMAIL_LIMIT);
      expect(mail.sent).toHaveLength(3);
      await ageCodes(prisma, 410);
      expect((await startRegister()).body).toEqual(EMAIL_LIMIT);
      await ageCodes(prisma, 10);
      expect((await startRegister()).status).toBe(202);
      expect(mail.sent).toHaveLength(4);
    });

    it('voids the old code once a new one is sent and forgets its pending data', async () => {
      await startRegister();
      const first = mail.lastCode(EMAIL);
      await ageCodes(prisma, 61);
      await startRegister({ ...valid, fullName: 'Vali Aliyev', phone: '90 555 66 77' });
      const second = mail.lastCode(EMAIL);
      const voided = await prisma.emailCode.findFirstOrThrow({ orderBy: { id: 'asc' } });
      expect(voided).toMatchObject(FORGOTTEN);
      if (first !== second) expect((await verifyRegister(first)).body).toEqual(CODE_INVALID);
      const res = await verifyRegister(second);
      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({ fullName: 'Vali Aliyev', phone: '+998905556677' });
    });

    it('answers EMAIL_TAKEN if the email got an account before the code was entered', async () => {
      await startRegister();
      await createUser();
      const res = await verifyRegister(mail.lastCode(EMAIL));
      expect(res.status).toBe(409);
      expect(res.body).toEqual({ code: 'EMAIL_TAKEN', message: "Bu email ro'yxatdan o'tgan" });
      expect(await prisma.user.count()).toBe(1);
    });

    it('answers EMAIL_FAILED, keeps the failed send counted and logs without the code', async () => {
      const logged = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      mail.failing = true;
      const res = await startRegister();
      expect(res.status).toBe(502);
      expect(res.body).toEqual(EMAIL_FAILED);
      expect(setCookieFor(res, 'hs_reg')).toBeUndefined();
      expect(logged).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(logged.mock.calls)).not.toContain(mail.lastTriedCode(EMAIL));
      const row = await prisma.emailCode.findFirstOrThrow();
      expect(row.consumedAt).not.toBeNull();
      expect(row).toMatchObject(FORGOTTEN);
      mail.failing = false;
      expect((await startRegister()).body).toMatchObject({ code: 'CODE_RESEND_WAIT' });
      await ageCodes(prisma, 61);
      expect((await startRegister()).status).toBe(202);
    });

    it('keeps the previous code working when the next mail fails', async () => {
      await startRegister();
      const first = mail.lastCode(EMAIL);
      await ageCodes(prisma, 61);
      jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      mail.failing = true;
      expect((await startRegister({ ...valid, fullName: 'Vali Aliyev' })).status).toBe(502);
      const res = await verifyRegister(first);
      expect(res.status).toBe(201);
      expect(res.body.user.fullName).toBe('Ali Valiyev');
    });

    it('has removed the old register route', async () => {
      const res = await request(server).post('/api/auth/register').send(valid);
      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ code: 'NOT_FOUND' });
      expect(await prisma.user.count()).toBe(0);
    });
  });

  describe('password reset', () => {
    it('answers the same for a registered and an unknown email, and mails only the registered one', async () => {
      await registerUser(request(server), mail, valid);
      mail.reset();
      await ageCodes(prisma, 61);
      const known = await startReset(EMAIL);
      const unknown = await startReset(OTHER);
      expect(known.status).toBe(202);
      expect(unknown.status).toBe(202);
      expect(known.body).toEqual(STARTED);
      expect(unknown.body).toEqual(known.body);
      await new Promise((resolve) => setImmediate(resolve));
      expect(mail.sent.map((m) => m.to)).toEqual([EMAIL]);
      expect(mail.lastCode(EMAIL)).toMatch(/^\d{6}$/);
    });

    it('applies the same waits and limits to an unknown email', async () => {
      await registerUser(request(server), mail, valid);
      await ageCodes(prisma, 61);
      for (const email of [EMAIL, OTHER]) {
        expect((await startReset(email)).status).toBe(202);
        const wait = await startReset(email);
        expect(wait.status).toBe(429);
        expect(wait.body).toMatchObject({ code: 'CODE_RESEND_WAIT' });
      }
      await ageCodes(prisma, 61);
      for (const email of [EMAIL, OTHER]) expect((await startReset(email)).status).toBe(202);
      await ageCodes(prisma, 61);
      expect((await startReset(EMAIL)).body).toEqual(EMAIL_LIMIT);
      expect((await startReset(OTHER)).status).toBe(202);
      await ageCodes(prisma, 61);
      expect((await startReset(OTHER)).body).toEqual(EMAIL_LIMIT);
    });

    it('answers a wrong code the same for a registered and an unknown email', async () => {
      await registerUser(request(server), mail, valid);
      await ageCodes(prisma, 61);
      await startReset(EMAIL);
      await startReset(OTHER);
      await new Promise((resolve) => setImmediate(resolve));
      const known = await reset(EMAIL, otherCode(mail.lastCode(EMAIL)));
      const unknown = await reset(OTHER, '123456');
      expect(known.status).toBe(400);
      expect(known.body).toEqual(CODE_INVALID);
      expect(unknown.status).toBe(400);
      expect(unknown.body).toEqual(CODE_INVALID);
    });

    it('sets the new password, opens a session and closes every old one', async () => {
      const first = request.agent(server);
      const second = request.agent(server);
      await registerUser(first, mail, valid);
      await second.post('/api/auth/login').send({ email: EMAIL, password: valid.password });
      expect((await second.get('/api/auth/me')).status).toBe(200);
      await ageCodes(prisma, 61);
      await startReset(EMAIL);
      await new Promise((resolve) => setImmediate(resolve));
      const fresh = request.agent(server);
      const res = await fresh
        .post('/api/auth/password/reset')
        .send({ email: 'Ali@Example.com ', code: mail.lastCode(EMAIL), password: 'yangi-parol-1' });
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        user: { id: 1, email: EMAIL, phone: PHONE, fullName: 'Ali Valiyev', role: 'CUSTOMER', masterStatus: null },
      });
      expect(res.headers['set-cookie'][0]).toMatch(/^hs_session=.+; .*HttpOnly/i);
      expect((await fresh.get('/api/auth/me')).status).toBe(200);
      for (const old of [first, second]) {
        const me = await old.get('/api/auth/me');
        expect(me.status).toBe(401);
        expect(me.body).toMatchObject({ code: 'UNAUTHENTICATED' });
      }
      expect((await request(server).post('/api/auth/login').send({ email: EMAIL, password: valid.password })).status).toBe(401);
      expect((await request(server).post('/api/auth/login').send({ email: EMAIL, password: 'yangi-parol-1' })).status).toBe(200);
    });

    it('checks the new password before spending an attempt', async () => {
      await createUser();
      await startReset(EMAIL);
      await new Promise((resolve) => setImmediate(resolve));
      const code = mail.lastCode(EMAIL);
      const short = await reset(EMAIL, code, 'qisqa');
      expect(short.status).toBe(400);
      expect(short.body).toMatchObject({ code: 'PASSWORD_SHORT' });
      const long = await reset(EMAIL, code, 'a'.repeat(73));
      expect(long.body).toMatchObject({ code: 'PASSWORD_LONG' });
      expect((await prisma.emailCode.findFirstOrThrow({ where: { purpose: 'RESET_PASSWORD' } })).attempts).toBe(0);
      expect((await reset(EMAIL, code)).status).toBe(200);
    });

    it('applies expiry, attempts and single use to reset codes', async () => {
      await createUser();
      await startReset(EMAIL);
      await new Promise((resolve) => setImmediate(resolve));
      const code = mail.lastCode(EMAIL);
      expect((await reset(EMAIL, code)).status).toBe(200);
      expect((await reset(EMAIL, code, 'uchinchi-parol')).body).toEqual(CODE_EXPIRED);
      await ageCodes(prisma, 61);
      await startReset(EMAIL);
      await new Promise((resolve) => setImmediate(resolve));
      await ageCodes(prisma, 301);
      expect((await reset(EMAIL, mail.lastCode(EMAIL))).body).toEqual(CODE_EXPIRED);
    });

    it('voids the old reset code once a new one is sent', async () => {
      await createUser();
      await startReset(EMAIL);
      await new Promise((resolve) => setImmediate(resolve));
      const first = mail.lastCode(EMAIL);
      await ageCodes(prisma, 61);
      await startReset(EMAIL);
      await new Promise((resolve) => setImmediate(resolve));
      const second = mail.lastCode(EMAIL);
      if (first !== second) expect((await reset(EMAIL, first)).body).toEqual(CODE_INVALID);
      expect((await reset(EMAIL, second)).status).toBe(200);
    });

    it('keeps register and reset codes apart', async () => {
      await registerUser(request(server), mail, valid);
      await ageCodes(prisma, 61);
      await startReset(EMAIL);
      await new Promise((resolve) => setImmediate(resolve));
      const res = await verifyRegister(mail.lastCode(EMAIL));
      expect(res.status).toBe(400);
      expect(res.body).toEqual(CODE_EXPIRED);
      await startRegister({ ...valid, email: THIRD });
      const other = await reset(THIRD, mail.lastCode(THIRD));
      expect(other.body).toEqual(CODE_EXPIRED);
    });

    it('answers 202 even when the mail cannot be sent, and logs without the code', async () => {
      await createUser();
      const logged = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      mail.failing = true;
      const res = await startReset(EMAIL);
      expect(res.status).toBe(202);
      expect(res.body).toEqual(STARTED);
      await new Promise((resolve) => setImmediate(resolve));
      expect(logged).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(logged.mock.calls)).not.toContain(mail.lastTriedCode(EMAIL));
    });

    it('answers 202 even when the sender throws synchronously', async () => {
      await createUser();
      jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      jest.spyOn(mail, 'send').mockImplementation(() => {
        throw new Error('sync boom');
      });
      const res = await startReset(EMAIL);
      expect(res.status).toBe(202);
      expect(res.body).toEqual(STARTED);
    });

    it('rejects a bad email with EMAIL_INVALID', async () => {
      expect((await startReset(PHONE)).body).toMatchObject({ code: 'EMAIL_INVALID' });
      expect((await reset('ali@example', '123456')).body).toMatchObject({ code: 'EMAIL_INVALID' });
      expect((await request(server).post('/api/auth/password/start').send({ phone: PHONE })).body).toMatchObject({
        code: 'EMAIL_INVALID',
      });
    });
  });

  describe('daily caps', () => {
    it('sends at most 10 mails a day to one email, the same for a registered and an unknown one', async () => {
      await createUser();
      for (let i = 0; i < 10; i++) {
        for (const email of [EMAIL, OTHER]) expect((await startReset(email)).status).toBe(202);
        await ageCodes(prisma, 201);
      }
      const known = await startReset(EMAIL);
      const unknown = await startReset(OTHER);
      expect(known.status).toBe(429);
      expect(known.body).toEqual(EMAIL_DAILY_LIMIT);
      expect(unknown.status).toBe(429);
      expect(unknown.body).toEqual(EMAIL_DAILY_LIMIT);
      expect((await startRegister({ ...valid, email: OTHER })).body).toEqual(EMAIL_DAILY_LIMIT);
      await ageCodes(prisma, DAY);
      expect((await startReset(EMAIL)).status).toBe(202);
      expect((await startReset(OTHER)).status).toBe(202);
    });

    it('stops accepting codes after 15 wrong attempts a day, the same for a registered and an unknown email', async () => {
      await createUser();
      const guess = async (email: string) => {
        await new Promise((resolve) => setImmediate(resolve));
        return reset(email, email === EMAIL ? otherCode(mail.lastCode(EMAIL)) : '123456');
      };
      for (let round = 0; round < 3; round++) {
        for (const email of [EMAIL, OTHER]) {
          expect((await startReset(email)).status).toBe(202);
          for (let i = 0; i < 4; i++) expect((await guess(email)).body).toEqual(CODE_INVALID);
        }
        await ageCodes(prisma, 201);
      }
      for (const email of [EMAIL, OTHER]) {
        expect((await startReset(email)).status).toBe(202);
        expect((await guess(email)).body).toEqual(CODE_INVALID);
        expect((await guess(email)).body).toEqual(CODE_INVALID);
        const fifteenth = await guess(email);
        expect(fifteenth.status).toBe(429);
        expect(fifteenth.body).toEqual(CODE_ATTEMPTS);
      }
      const right = await reset(EMAIL, mail.lastCode(EMAIL));
      expect(right.status).toBe(429);
      expect(right.body).toEqual(CODE_ATTEMPTS);
      expect((await guess(OTHER)).body).toEqual(CODE_ATTEMPTS);
      await ageCodes(prisma, DAY);
      expect((await startReset(EMAIL)).status).toBe(202);
      await new Promise((resolve) => setImmediate(resolve));
      expect((await reset(EMAIL, mail.lastCode(EMAIL))).status).toBe(200);
    });

    it('counts wrong registration attempts toward the daily limit as well', async () => {
      for (let round = 0; round < 3; round++) {
        await startRegister();
        for (let i = 0; i < 5; i++) await verifyRegister(otherCode(mail.lastCode(EMAIL)));
        await ageCodes(prisma, 201);
      }
      await startRegister();
      const res = await verifyRegister(mail.lastCode(EMAIL));
      expect(res.status).toBe(429);
      expect(res.body).toEqual(CODE_ATTEMPTS);
    });

    it('refuses every email with EMAIL_UNAVAILABLE once the daily budget is spent, and logs one line', async () => {
      await createUser();
      const expiresAt = new Date(Date.now() + 300_000);
      await prisma.emailCode.createMany({
        data: Array.from({ length: 500 }, (_, i) => ({
          email: `user${i}@example.com`,
          purpose: 'REGISTER' as const,
          codeHash: 'f'.repeat(64),
          expiresAt,
        })),
      });
      const logged = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      const res = await startRegister({ ...valid, email: THIRD });
      expect(res.status).toBe(503);
      expect(res.body).toEqual(EMAIL_UNAVAILABLE);
      expect(logged).toHaveBeenCalledTimes(1);
      for (const email of [EMAIL, OTHER]) {
        const reply = await startReset(email);
        expect(reply.status).toBe(503);
        expect(reply.body).toEqual(EMAIL_UNAVAILABLE);
      }
      expect(mail.tried).toHaveLength(0);
      await ageCodes(prisma, DAY);
      expect((await startRegister({ ...valid, email: THIRD })).status).toBe(202);
    });

    it('reads the daily budget from EMAIL_DAILY_BUDGET', async () => {
      const previous = process.env.EMAIL_DAILY_BUDGET;
      process.env.EMAIL_DAILY_BUDGET = '2';
      const small = await createApp({ emailSender: mail });
      await small.init();
      try {
        jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        const start = (email: string) => request(small.getHttpServer()).post('/api/auth/password/start').send({ email });
        expect((await start('bir@example.com')).status).toBe(202);
        expect((await start('ikki@example.com')).status).toBe(202);
        expect((await start('uch@example.com')).body).toEqual(EMAIL_UNAVAILABLE);
      } finally {
        await small.close();
        if (previous === undefined) delete process.env.EMAIL_DAILY_BUDGET;
        else process.env.EMAIL_DAILY_BUDGET = previous;
      }
    });

    it('deletes codes older than a day when a new code is requested', async () => {
      await startRegister();
      await ageCodes(prisma, DAY + 1);
      await startReset(OTHER);
      expect(await prisma.emailCode.count({ where: { email: EMAIL } })).toBe(0);
      expect(await prisma.emailCode.count({ where: { email: OTHER } })).toBe(1);
    });
  });
});
