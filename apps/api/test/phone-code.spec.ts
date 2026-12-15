import { INestApplication, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app.factory';
import { ageCodes, resetDb } from './helpers/db';
import { FakeSms, cookieFrom, otherCode, registerUser, setCookieFor } from './helpers/sms';

const PHONE = '+998901234567';
const OTHER = '+998909998877';
const DAY = 24 * 60 * 60;
const valid = { phone: '90 123 45 67', password: 'parol12345', fullName: 'Ali Valiyev', role: 'CUSTOMER' };
const STARTED = { expiresIn: 300, resendIn: 60 };
const CODE_INVALID = { code: 'CODE_INVALID', message: "Kod noto'g'ri" };
const CODE_EXPIRED = { code: 'CODE_EXPIRED', message: "Kod muddati tugadi. Yangi kod so'rang" };
const CODE_ATTEMPTS = { code: 'CODE_ATTEMPTS', message: "Urinishlar tugadi. Yangi kod so'rang" };
const SMS_LIMIT = { code: 'SMS_LIMIT', message: "SMS juda ko'p so'raldi. 10 daqiqadan keyin urinib ko'ring" };
const SMS_FAILED = { code: 'SMS_FAILED', message: "SMS yuborib bo'lmadi. Birozdan keyin qayta urinib ko'ring" };
const SMS_DAILY_LIMIT = {
  code: 'SMS_DAILY_LIMIT',
  message: "Bugun bu raqamga juda ko'p SMS yuborildi. Ertaga qayta urinib ko'ring",
};
const SMS_UNAVAILABLE = { code: 'SMS_UNAVAILABLE', message: "SMS xizmati vaqtincha ishlamayapti. Keyinroq urinib ko'ring" };
const RESEND_WAIT_MESSAGE = "Yangi kodni biroz keyin so'rang";

describe('phone codes', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;
  let regCookie = '';
  const prisma = new PrismaClient();
  const sms = new FakeSms();

  beforeAll(async () => {
    app = await createApp({ smsSender: sms });
    await app.init();
    server = app.getHttpServer();
  });

  beforeEach(async () => {
    await resetDb(prisma);
    sms.reset();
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
  const verifyRegister = (code: string, phone = valid.phone, cookie = regCookie) =>
    request(server).post('/api/auth/register/verify').set('Cookie', cookie).send({ phone, code });
  const startReset = (phone: string) => request(server).post('/api/auth/password/start').send({ phone });
  const reset = (phone: string, code: string, password = 'yangi-parol-1') =>
    request(server).post('/api/auth/password/reset').send({ phone, code, password });
  const createUser = (phone = PHONE) =>
    prisma.user.create({ data: { phone, passwordHash: 'x', fullName: 'Ali Valiyev', role: 'CUSTOMER' } });

  describe('registration', () => {
    it('sends a 6-digit code in the agreed text and opens no account yet', async () => {
      const res = await startRegister();
      expect(res.status).toBe(202);
      expect(res.body).toEqual(STARTED);
      expect(sms.sent).toHaveLength(1);
      expect(sms.sent[0].phone).toBe(PHONE);
      const code = sms.lastCode(PHONE);
      expect(code).toMatch(/^\d{6}$/);
      expect(sms.sent[0].text).toBe(`Home Service tasdiqlash kodi: ${code}. Kodni hech kimga aytmang.`);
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
      const res = await agent.post('/api/auth/register/verify').send({ phone: '998901234567', code: sms.lastCode(PHONE) });
      expect(res.status).toBe(201);
      expect(res.body).toEqual({ user: { id: 1, phone: PHONE, fullName: 'Ali Valiyev', role: 'MASTER', masterStatus: 'PENDING' } });
      expect(res.headers['set-cookie'][0]).toMatch(/^hs_session=.+; .*HttpOnly/i);
      const cleared = setCookieFor(res, 'hs_reg');
      expect(cleared).toMatch(/^hs_reg=;/);
      expect(cleared).toMatch(/; Path=\/api\/auth\/register(;|$)/);
      expect(cleared).toMatch(/; Expires=Thu, 01 Jan 1970/);
      expect((await agent.get('/api/auth/me')).body.user.phone).toBe(PHONE);
      const login = await request(server).post('/api/auth/login').send({ phone: PHONE, password: valid.password });
      expect(login.status).toBe(200);
    });

    it('never keeps the code or the registration nonce in the clear and never returns the code', async () => {
      const res = await startRegister();
      const code = sms.lastCode(PHONE);
      const nonce = regCookie.split('=')[1];
      expect(JSON.stringify(res.body)).not.toContain(code);
      const row = await prisma.phoneCode.findFirstOrThrow();
      expect(row.codeHash).toMatch(/^[0-9a-f]{64}$/);
      expect(row.nonceHash).toMatch(/^[0-9a-f]{64}$/);
      expect(JSON.stringify(row)).not.toContain(code);
      expect(JSON.stringify(row)).not.toContain(nonce);
      const wrong = await verifyRegister(otherCode(code));
      expect(JSON.stringify(wrong.body)).not.toContain(code);
    });

    it('rejects a wrong code without opening an account', async () => {
      await startRegister();
      const res = await verifyRegister(otherCode(sms.lastCode(PHONE)));
      expect(res.status).toBe(400);
      expect(res.body).toEqual(CODE_INVALID);
      expect(await prisma.user.count()).toBe(0);
    });

    it.each([['12345'], ['1234567'], ['abcdef'], [123456], [null]])('answers a malformed code %j with CODE_INVALID', async (code) => {
      await startRegister();
      const res = await request(server).post('/api/auth/register/verify').set('Cookie', regCookie).send({ phone: valid.phone, code });
      expect(res.status).toBe(400);
      expect(res.body).toEqual(CODE_INVALID);
    });

    it('answers a bad phone on verify with PHONE_INVALID', async () => {
      const res = await verifyRegister('123456', '12345');
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ code: 'PHONE_INVALID' });
    });

    it('refuses the right code without the registration cookie and counts it as a wrong attempt', async () => {
      await startRegister();
      const code = sms.lastCode(PHONE);
      for (const cookie of ['', 'hs_reg=', 'hs_reg=abc', `hs_reg=${'A'.repeat(43)}`]) {
        const res = await verifyRegister(code, valid.phone, cookie);
        expect(res.status).toBe(400);
        expect(res.body).toEqual(CODE_INVALID);
      }
      expect((await prisma.phoneCode.findFirstOrThrow()).attempts).toBe(4);
      expect(await prisma.user.count()).toBe(0);
      expect((await verifyRegister(code)).status).toBe(201);
    });

    it('does not let someone who restarts registration for another phone take it over', async () => {
      const victim = await startRegister();
      const victimCookie = cookieFrom(victim, 'hs_reg');
      await ageCodes(prisma, 61);
      const attacker = await request(server)
        .post('/api/auth/register/start')
        .send({ ...valid, password: 'buzgunchi-parol', fullName: 'Buzg`unchi', role: 'MASTER' });
      expect(attacker.status).toBe(202);
      const attackerCookie = cookieFrom(attacker, 'hs_reg');
      const latest = sms.lastCode(PHONE);
      const byVictim = await verifyRegister(latest, valid.phone, victimCookie);
      expect(byVictim.status).toBe(400);
      expect(byVictim.body).toEqual(CODE_INVALID);
      const byAttacker = await verifyRegister(otherCode(latest), valid.phone, attackerCookie);
      expect(byAttacker.status).toBe(400);
      expect(byAttacker.body).toEqual(CODE_INVALID);
      expect(await prisma.user.count()).toBe(0);
      expect((await request(server).post('/api/auth/login').send({ phone: PHONE, password: 'buzgunchi-parol' })).status).toBe(401);
    });

    it('burns the code after 5 wrong attempts', async () => {
      await startRegister();
      const code = sms.lastCode(PHONE);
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
      const code = sms.lastCode(PHONE);
      for (let i = 0; i < 4; i++) expect((await verifyRegister(otherCode(code))).body).toEqual(CODE_INVALID);
      expect((await verifyRegister(code)).status).toBe(201);
    });

    it('counts parallel wrong attempts without losing any', async () => {
      await startRegister();
      const code = sms.lastCode(PHONE);
      const results = await Promise.all(Array.from({ length: 8 }, () => verifyRegister(otherCode(code))));
      expect(results.filter((r) => r.status === 400)).toHaveLength(4);
      expect(results.filter((r) => r.status === 429)).toHaveLength(4);
      expect((await verifyRegister(code)).body).toEqual(CODE_ATTEMPTS);
    });

    it('rejects an expired code and a phone with no code', async () => {
      expect((await verifyRegister('123456')).body).toEqual(CODE_EXPIRED);
      await startRegister();
      await ageCodes(prisma, 301);
      const res = await verifyRegister(sms.lastCode(PHONE));
      expect(res.status).toBe(400);
      expect(res.body).toEqual(CODE_EXPIRED);
      expect(await prisma.user.count()).toBe(0);
    });

    it('accepts a code just before it expires', async () => {
      await startRegister();
      await ageCodes(prisma, 290);
      expect((await verifyRegister(sms.lastCode(PHONE))).status).toBe(201);
    });

    it('uses a code only once and forgets the pending data', async () => {
      await startRegister();
      const code = sms.lastCode(PHONE);
      expect((await verifyRegister(code)).status).toBe(201);
      const again = await verifyRegister(code);
      expect(again.status).toBe(400);
      expect(again.body).toEqual(CODE_EXPIRED);
      expect(await prisma.user.count()).toBe(1);
      const row = await prisma.phoneCode.findFirstOrThrow();
      expect(row).toMatchObject({ fullName: null, role: null, passwordHash: null, nonceHash: null });
      expect(row.consumedAt).not.toBeNull();
    });

    it('opens one account when the right code is sent twice at once', async () => {
      await startRegister();
      const code = sms.lastCode(PHONE);
      const results = await Promise.all([verifyRegister(code), verifyRegister(code)]);
      expect(results.map((r) => r.status).sort()).toEqual([201, 400]);
      expect(await prisma.user.count()).toBe(1);
    });

    it('sends one code when start is sent several times at once', async () => {
      const results = await Promise.all(Array.from({ length: 4 }, () => startRegister()));
      expect(results.filter((r) => r.status === 202)).toHaveLength(1);
      expect(results.filter((r) => r.status === 429).map((r) => r.body.code)).toEqual(Array(3).fill('CODE_RESEND_WAIT'));
      expect(sms.sent).toHaveLength(1);
      expect(await prisma.phoneCode.count()).toBe(1);
    });

    it('asks to wait before sending another code within 60 seconds', async () => {
      await startRegister();
      await ageCodes(prisma, 15);
      const res = await startRegister();
      expect(res.status).toBe(429);
      expect(res.body).toEqual({ code: 'CODE_RESEND_WAIT', message: RESEND_WAIT_MESSAGE, retryIn: expect.any(Number) });
      expect(res.body.retryIn).toBeGreaterThanOrEqual(44);
      expect(res.body.retryIn).toBeLessThanOrEqual(45);
      expect(sms.sent).toHaveLength(1);
      await ageCodes(prisma, 46);
      expect((await startRegister()).status).toBe(202);
      expect(sms.sent).toHaveLength(2);
    });

    it('checks the waits before hashing the password', async () => {
      await startRegister();
      const hash = jest.spyOn(bcrypt, 'hash');
      expect((await startRegister()).status).toBe(429);
      expect(hash).not.toHaveBeenCalled();
    });

    it('sends at most 3 codes to one phone in 10 minutes', async () => {
      for (let i = 0; i < 3; i++) {
        expect((await startRegister()).status).toBe(202);
        await ageCodes(prisma, 61);
      }
      const res = await startRegister();
      expect(res.status).toBe(429);
      expect(res.body).toEqual(SMS_LIMIT);
      expect(sms.sent).toHaveLength(3);
      await ageCodes(prisma, 410);
      expect((await startRegister()).body).toEqual(SMS_LIMIT);
      await ageCodes(prisma, 10);
      expect((await startRegister()).status).toBe(202);
      expect(sms.sent).toHaveLength(4);
    });

    it('voids the old code once a new one is sent and forgets its pending data', async () => {
      await startRegister();
      const first = sms.lastCode(PHONE);
      await ageCodes(prisma, 61);
      await startRegister({ ...valid, fullName: 'Vali Aliyev' });
      const second = sms.lastCode(PHONE);
      const voided = await prisma.phoneCode.findFirstOrThrow({ orderBy: { id: 'asc' } });
      expect(voided).toMatchObject({ fullName: null, role: null, passwordHash: null, nonceHash: null });
      if (first !== second) expect((await verifyRegister(first)).body).toEqual(CODE_INVALID);
      const res = await verifyRegister(second);
      expect(res.status).toBe(201);
      expect(res.body.user.fullName).toBe('Vali Aliyev');
    });

    it('answers PHONE_TAKEN if the phone got an account before the code was entered', async () => {
      await startRegister();
      await createUser();
      const res = await verifyRegister(sms.lastCode(PHONE));
      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({ code: 'PHONE_TAKEN' });
      expect(await prisma.user.count()).toBe(1);
    });

    it('answers SMS_FAILED, keeps the failed send counted and logs without the code', async () => {
      const logged = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      sms.failing = true;
      const res = await startRegister();
      expect(res.status).toBe(502);
      expect(res.body).toEqual(SMS_FAILED);
      expect(setCookieFor(res, 'hs_reg')).toBeUndefined();
      expect(logged).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(logged.mock.calls)).not.toContain(sms.lastTriedCode(PHONE));
      const row = await prisma.phoneCode.findFirstOrThrow();
      expect(row.consumedAt).not.toBeNull();
      expect(row).toMatchObject({ fullName: null, role: null, passwordHash: null, nonceHash: null });
      sms.failing = false;
      expect((await startRegister()).body).toMatchObject({ code: 'CODE_RESEND_WAIT' });
      await ageCodes(prisma, 61);
      expect((await startRegister()).status).toBe(202);
    });

    it('keeps the previous code working when the next SMS fails', async () => {
      await startRegister();
      const first = sms.lastCode(PHONE);
      await ageCodes(prisma, 61);
      jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      sms.failing = true;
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
    it('answers the same for a registered and an unknown phone, and texts only the registered one', async () => {
      await registerUser(request(server), sms, valid);
      sms.reset();
      await ageCodes(prisma, 61);
      const known = await startReset(PHONE);
      const unknown = await startReset(OTHER);
      expect(known.status).toBe(202);
      expect(unknown.status).toBe(202);
      expect(known.body).toEqual(STARTED);
      expect(unknown.body).toEqual(known.body);
      await new Promise((resolve) => setImmediate(resolve));
      expect(sms.sent.map((s) => s.phone)).toEqual([PHONE]);
      expect(sms.lastCode(PHONE)).toMatch(/^\d{6}$/);
    });

    it('applies the same waits and limits to an unknown phone', async () => {
      await registerUser(request(server), sms, valid);
      await ageCodes(prisma, 61);
      for (const phone of [PHONE, OTHER]) {
        expect((await startReset(phone)).status).toBe(202);
        const wait = await startReset(phone);
        expect(wait.status).toBe(429);
        expect(wait.body).toMatchObject({ code: 'CODE_RESEND_WAIT' });
      }
      await ageCodes(prisma, 61);
      for (const phone of [PHONE, OTHER]) expect((await startReset(phone)).status).toBe(202);
      await ageCodes(prisma, 61);
      expect((await startReset(PHONE)).body).toEqual(SMS_LIMIT);
      expect((await startReset(OTHER)).status).toBe(202);
      await ageCodes(prisma, 61);
      expect((await startReset(OTHER)).body).toEqual(SMS_LIMIT);
    });

    it('answers a wrong code the same for a registered and an unknown phone', async () => {
      await registerUser(request(server), sms, valid);
      await ageCodes(prisma, 61);
      await startReset(PHONE);
      await startReset(OTHER);
      await new Promise((resolve) => setImmediate(resolve));
      const known = await reset(PHONE, otherCode(sms.lastCode(PHONE)));
      const unknown = await reset(OTHER, '123456');
      expect(known.status).toBe(400);
      expect(known.body).toEqual(CODE_INVALID);
      expect(unknown.status).toBe(400);
      expect(unknown.body).toEqual(CODE_INVALID);
    });

    it('sets the new password, opens a session and closes every old one', async () => {
      const first = request.agent(server);
      const second = request.agent(server);
      await registerUser(first, sms, valid);
      await second.post('/api/auth/login').send({ phone: PHONE, password: valid.password });
      expect((await second.get('/api/auth/me')).status).toBe(200);
      await ageCodes(prisma, 61);
      await startReset(PHONE);
      await new Promise((resolve) => setImmediate(resolve));
      const fresh = request.agent(server);
      const res = await fresh
        .post('/api/auth/password/reset')
        .send({ phone: '90 123 45 67', code: sms.lastCode(PHONE), password: 'yangi-parol-1' });
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ user: { id: 1, phone: PHONE, fullName: 'Ali Valiyev', role: 'CUSTOMER', masterStatus: null } });
      expect(res.headers['set-cookie'][0]).toMatch(/^hs_session=.+; .*HttpOnly/i);
      expect((await fresh.get('/api/auth/me')).status).toBe(200);
      for (const old of [first, second]) {
        const me = await old.get('/api/auth/me');
        expect(me.status).toBe(401);
        expect(me.body).toMatchObject({ code: 'UNAUTHENTICATED' });
      }
      expect((await request(server).post('/api/auth/login').send({ phone: PHONE, password: valid.password })).status).toBe(401);
      expect((await request(server).post('/api/auth/login').send({ phone: PHONE, password: 'yangi-parol-1' })).status).toBe(200);
    });

    it('checks the new password before spending an attempt', async () => {
      await createUser();
      await startReset(PHONE);
      await new Promise((resolve) => setImmediate(resolve));
      const code = sms.lastCode(PHONE);
      const short = await reset(PHONE, code, 'qisqa');
      expect(short.status).toBe(400);
      expect(short.body).toMatchObject({ code: 'PASSWORD_SHORT' });
      const long = await reset(PHONE, code, 'a'.repeat(73));
      expect(long.body).toMatchObject({ code: 'PASSWORD_LONG' });
      expect((await prisma.phoneCode.findFirstOrThrow({ where: { purpose: 'RESET_PASSWORD' } })).attempts).toBe(0);
      expect((await reset(PHONE, code)).status).toBe(200);
    });

    it('applies expiry, attempts and single use to reset codes', async () => {
      await createUser();
      await startReset(PHONE);
      await new Promise((resolve) => setImmediate(resolve));
      const code = sms.lastCode(PHONE);
      expect((await reset(PHONE, code)).status).toBe(200);
      expect((await reset(PHONE, code, 'uchinchi-parol')).body).toEqual(CODE_EXPIRED);
      await ageCodes(prisma, 61);
      await startReset(PHONE);
      await new Promise((resolve) => setImmediate(resolve));
      await ageCodes(prisma, 301);
      expect((await reset(PHONE, sms.lastCode(PHONE))).body).toEqual(CODE_EXPIRED);
    });

    it('voids the old reset code once a new one is sent', async () => {
      await createUser();
      await startReset(PHONE);
      await new Promise((resolve) => setImmediate(resolve));
      const first = sms.lastCode(PHONE);
      await ageCodes(prisma, 61);
      await startReset(PHONE);
      await new Promise((resolve) => setImmediate(resolve));
      const second = sms.lastCode(PHONE);
      if (first !== second) expect((await reset(PHONE, first)).body).toEqual(CODE_INVALID);
      expect((await reset(PHONE, second)).status).toBe(200);
    });

    it('keeps register and reset codes apart', async () => {
      await registerUser(request(server), sms, valid);
      await ageCodes(prisma, 61);
      await startReset(PHONE);
      await new Promise((resolve) => setImmediate(resolve));
      const res = await verifyRegister(sms.lastCode(PHONE));
      expect(res.status).toBe(400);
      expect(res.body).toEqual(CODE_EXPIRED);
      await startRegister({ ...valid, phone: '90 555 66 77' });
      const other = await reset('+998905556677', sms.lastCode('+998905556677'));
      expect(other.body).toEqual(CODE_EXPIRED);
    });

    it('answers 202 even when the SMS cannot be sent, and logs without the code', async () => {
      await createUser();
      const logged = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      sms.failing = true;
      const res = await startReset(PHONE);
      expect(res.status).toBe(202);
      expect(res.body).toEqual(STARTED);
      await new Promise((resolve) => setImmediate(resolve));
      expect(logged).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(logged.mock.calls)).not.toContain(sms.lastTriedCode(PHONE));
    });

    it('answers 202 even when the sender throws synchronously', async () => {
      await createUser();
      jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      jest.spyOn(sms, 'send').mockImplementation(() => {
        throw new Error('sync boom');
      });
      const res = await startReset(PHONE);
      expect(res.status).toBe(202);
      expect(res.body).toEqual(STARTED);
    });

    it('rejects a bad phone with PHONE_INVALID', async () => {
      expect((await startReset('12345')).body).toMatchObject({ code: 'PHONE_INVALID' });
      expect((await reset('12345', '123456')).body).toMatchObject({ code: 'PHONE_INVALID' });
    });
  });

  describe('daily caps', () => {
    it('sends at most 10 SMS a day to one phone, the same for a registered and an unknown one', async () => {
      await createUser();
      for (let i = 0; i < 10; i++) {
        for (const phone of [PHONE, OTHER]) expect((await startReset(phone)).status).toBe(202);
        await ageCodes(prisma, 201);
      }
      const known = await startReset(PHONE);
      const unknown = await startReset(OTHER);
      expect(known.status).toBe(429);
      expect(known.body).toEqual(SMS_DAILY_LIMIT);
      expect(unknown.status).toBe(429);
      expect(unknown.body).toEqual(SMS_DAILY_LIMIT);
      expect((await startRegister({ ...valid, phone: OTHER })).body).toEqual(SMS_DAILY_LIMIT);
      await ageCodes(prisma, DAY);
      expect((await startReset(PHONE)).status).toBe(202);
      expect((await startReset(OTHER)).status).toBe(202);
    });

    it('stops accepting codes after 15 wrong attempts a day, the same for a registered and an unknown phone', async () => {
      await createUser();
      const guess = async (phone: string) => {
        await new Promise((resolve) => setImmediate(resolve));
        return reset(phone, phone === PHONE ? otherCode(sms.lastCode(PHONE)) : '123456');
      };
      for (let round = 0; round < 3; round++) {
        for (const phone of [PHONE, OTHER]) {
          expect((await startReset(phone)).status).toBe(202);
          for (let i = 0; i < 4; i++) expect((await guess(phone)).body).toEqual(CODE_INVALID);
        }
        await ageCodes(prisma, 201);
      }
      for (const phone of [PHONE, OTHER]) {
        expect((await startReset(phone)).status).toBe(202);
        expect((await guess(phone)).body).toEqual(CODE_INVALID);
        expect((await guess(phone)).body).toEqual(CODE_INVALID);
        const fifteenth = await guess(phone);
        expect(fifteenth.status).toBe(429);
        expect(fifteenth.body).toEqual(CODE_ATTEMPTS);
      }
      const right = await reset(PHONE, sms.lastCode(PHONE));
      expect(right.status).toBe(429);
      expect(right.body).toEqual(CODE_ATTEMPTS);
      expect((await guess(OTHER)).body).toEqual(CODE_ATTEMPTS);
      await ageCodes(prisma, DAY);
      expect((await startReset(PHONE)).status).toBe(202);
      await new Promise((resolve) => setImmediate(resolve));
      expect((await reset(PHONE, sms.lastCode(PHONE))).status).toBe(200);
    });

    it('counts wrong registration attempts toward the daily limit as well', async () => {
      for (let round = 0; round < 3; round++) {
        await startRegister();
        for (let i = 0; i < 5; i++) await verifyRegister(otherCode(sms.lastCode(PHONE)));
        await ageCodes(prisma, 201);
      }
      await startRegister();
      const res = await verifyRegister(sms.lastCode(PHONE));
      expect(res.status).toBe(429);
      expect(res.body).toEqual(CODE_ATTEMPTS);
    });

    it('refuses every phone with SMS_UNAVAILABLE once the daily budget is spent, and logs one line', async () => {
      await createUser();
      const expiresAt = new Date(Date.now() + 300_000);
      await prisma.phoneCode.createMany({
        data: Array.from({ length: 500 }, (_, i) => ({
          phone: `+99899${String(i).padStart(7, '0')}`,
          purpose: 'REGISTER' as const,
          codeHash: 'f'.repeat(64),
          expiresAt,
        })),
      });
      const logged = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      const res = await startRegister({ ...valid, phone: '90 555 66 77' });
      expect(res.status).toBe(503);
      expect(res.body).toEqual(SMS_UNAVAILABLE);
      expect(logged).toHaveBeenCalledTimes(1);
      for (const phone of [PHONE, OTHER]) {
        const reply = await startReset(phone);
        expect(reply.status).toBe(503);
        expect(reply.body).toEqual(SMS_UNAVAILABLE);
      }
      expect(sms.tried).toHaveLength(0);
      await ageCodes(prisma, DAY);
      expect((await startRegister({ ...valid, phone: '90 555 66 77' })).status).toBe(202);
    });

    it('reads the daily budget from SMS_DAILY_BUDGET', async () => {
      const previous = process.env.SMS_DAILY_BUDGET;
      process.env.SMS_DAILY_BUDGET = '2';
      const small = await createApp({ smsSender: sms });
      await small.init();
      try {
        jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        const start = (phone: string) => request(small.getHttpServer()).post('/api/auth/password/start').send({ phone });
        expect((await start('+998901111111')).status).toBe(202);
        expect((await start('+998902222222')).status).toBe(202);
        expect((await start('+998903333333')).body).toEqual(SMS_UNAVAILABLE);
      } finally {
        await small.close();
        if (previous === undefined) delete process.env.SMS_DAILY_BUDGET;
        else process.env.SMS_DAILY_BUDGET = previous;
      }
    });

    it('deletes codes older than a day when a new code is requested', async () => {
      await startRegister();
      await ageCodes(prisma, DAY + 1);
      await startReset(OTHER);
      expect(await prisma.phoneCode.count({ where: { phone: PHONE } })).toBe(0);
      expect(await prisma.phoneCode.count({ where: { phone: OTHER } })).toBe(1);
    });
  });
});
