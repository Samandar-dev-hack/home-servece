import { INestApplication, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { createApp } from '../src/app.factory';
import { ageCodes, resetDb } from './helpers/db';
import { FakeSms, otherCode, registerUser } from './helpers/sms';

const PHONE = '+998901234567';
const valid = { phone: '90 123 45 67', password: 'parol12345', fullName: 'Ali Valiyev', role: 'CUSTOMER' };
const STARTED = { expiresIn: 300, resendIn: 60 };
const CODE_INVALID = { code: 'CODE_INVALID', message: "Kod noto'g'ri" };
const CODE_EXPIRED = { code: 'CODE_EXPIRED', message: "Kod muddati tugadi. Yangi kod so'rang" };
const CODE_ATTEMPTS = { code: 'CODE_ATTEMPTS', message: "Urinishlar tugadi. Yangi kod so'rang" };
const SMS_LIMIT = { code: 'SMS_LIMIT', message: "SMS juda ko'p so'raldi. 10 daqiqadan keyin urinib ko'ring" };
const SMS_FAILED = { code: 'SMS_FAILED', message: "SMS yuborib bo'lmadi. Birozdan keyin qayta urinib ko'ring" };
const RESEND_WAIT_MESSAGE = "Yangi kodni biroz keyin so'rang";

describe('phone codes', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;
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
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  const startRegister = (body: object = valid) => request(server).post('/api/auth/register/start').send(body);
  const verifyRegister = (code: string, phone = valid.phone) =>
    request(server).post('/api/auth/register/verify').send({ phone, code });
  const startReset = (phone: string) => request(server).post('/api/auth/password/start').send({ phone });
  const reset = (phone: string, code: string, password = 'yangi-parol-1') =>
    request(server).post('/api/auth/password/reset').send({ phone, code, password });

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

    it('opens the account and a session when the code is right', async () => {
      const agent = request.agent(server);
      await agent.post('/api/auth/register/start').send({ ...valid, role: 'MASTER' });
      const res = await agent.post('/api/auth/register/verify').send({ phone: '998901234567', code: sms.lastCode(PHONE) });
      expect(res.status).toBe(201);
      expect(res.body).toEqual({ user: { id: 1, phone: PHONE, fullName: 'Ali Valiyev', role: 'MASTER', masterStatus: 'PENDING' } });
      expect(res.headers['set-cookie'][0]).toMatch(/^hs_session=.+; .*HttpOnly/i);
      expect((await agent.get('/api/auth/me')).body.user.phone).toBe(PHONE);
      const login = await request(server).post('/api/auth/login').send({ phone: PHONE, password: valid.password });
      expect(login.status).toBe(200);
    });

    it('never keeps the code in the clear and never returns it', async () => {
      const res = await startRegister();
      const code = sms.lastCode(PHONE);
      expect(JSON.stringify(res.body)).not.toContain(code);
      const row = await prisma.phoneCode.findFirstOrThrow();
      expect(row.codeHash).toMatch(/^[0-9a-f]{64}$/);
      expect(JSON.stringify(row)).not.toContain(code);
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
      const res = await request(server).post('/api/auth/register/verify').send({ phone: valid.phone, code });
      expect(res.status).toBe(400);
      expect(res.body).toEqual(CODE_INVALID);
    });

    it('answers a bad phone on verify with PHONE_INVALID', async () => {
      const res = await verifyRegister('123456', '12345');
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({ code: 'PHONE_INVALID' });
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

    it('uses a code only once', async () => {
      await startRegister();
      const code = sms.lastCode(PHONE);
      expect((await verifyRegister(code)).status).toBe(201);
      const again = await verifyRegister(code);
      expect(again.status).toBe(400);
      expect(again.body).toEqual(CODE_EXPIRED);
      expect(await prisma.user.count()).toBe(1);
    });

    it('opens one account when the right code is sent twice at once', async () => {
      await startRegister();
      const code = sms.lastCode(PHONE);
      const results = await Promise.all([verifyRegister(code), verifyRegister(code)]);
      expect(results.map((r) => r.status).sort()).toEqual([201, 400]);
      expect(await prisma.user.count()).toBe(1);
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

    it('voids the old code once a new one is sent', async () => {
      await startRegister();
      const first = sms.lastCode(PHONE);
      await ageCodes(prisma, 61);
      await startRegister({ ...valid, fullName: 'Vali Aliyev' });
      const second = sms.lastCode(PHONE);
      if (first !== second) expect((await verifyRegister(first)).body).toEqual(CODE_INVALID);
      const res = await verifyRegister(second);
      expect(res.status).toBe(201);
      expect(res.body.user.fullName).toBe('Vali Aliyev');
    });

    it('answers PHONE_TAKEN if the phone got an account before the code was entered', async () => {
      await startRegister();
      await prisma.user.create({ data: { phone: PHONE, passwordHash: 'x', fullName: 'Boshqa', role: 'CUSTOMER' } });
      const res = await verifyRegister(sms.lastCode(PHONE));
      expect(res.status).toBe(409);
      expect(res.body).toMatchObject({ code: 'PHONE_TAKEN' });
      expect(await prisma.user.count()).toBe(1);
    });

    it('answers SMS_FAILED when the SMS cannot be sent and lets the user try again at once', async () => {
      const logged = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      sms.failing = true;
      const res = await startRegister();
      expect(res.status).toBe(502);
      expect(res.body).toEqual(SMS_FAILED);
      expect(logged).toHaveBeenCalledTimes(1);
      expect(await prisma.phoneCode.count()).toBe(0);
      sms.failing = false;
      expect((await startRegister()).status).toBe(202);
    });

    it('has removed the old register route', async () => {
      const res = await request(server).post('/api/auth/register').send(valid);
      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({ code: 'NOT_FOUND' });
      expect(await prisma.user.count()).toBe(0);
    });
  });

  describe('password reset', () => {
    const OTHER = '+998909998877';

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
      const fresh = request.agent(server);
      const res = await fresh.post('/api/auth/password/reset').send({ phone: '90 123 45 67', code: sms.lastCode(PHONE), password: 'yangi-parol-1' });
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
      await registerUser(request(server), sms, valid);
      await ageCodes(prisma, 61);
      await startReset(PHONE);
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
      await registerUser(request(server), sms, valid);
      await ageCodes(prisma, 61);
      await startReset(PHONE);
      const code = sms.lastCode(PHONE);
      expect((await reset(PHONE, code)).status).toBe(200);
      expect((await reset(PHONE, code, 'uchinchi-parol')).body).toEqual(CODE_EXPIRED);
      await ageCodes(prisma, 61);
      await startReset(PHONE);
      await ageCodes(prisma, 301);
      expect((await reset(PHONE, sms.lastCode(PHONE))).body).toEqual(CODE_EXPIRED);
    });

    it('keeps register and reset codes apart', async () => {
      await registerUser(request(server), sms, valid);
      await ageCodes(prisma, 61);
      await startReset(PHONE);
      const res = await verifyRegister(sms.lastCode(PHONE));
      expect(res.status).toBe(400);
      expect(res.body).toEqual(CODE_EXPIRED);
      await startRegister({ ...valid, phone: '90 555 66 77' });
      const other = await reset('+998905556677', sms.lastCode('+998905556677'));
      expect(other.body).toEqual(CODE_EXPIRED);
    });

    it('answers 202 even when the SMS cannot be sent, so it reveals nothing', async () => {
      await registerUser(request(server), sms, valid);
      await ageCodes(prisma, 61);
      const logged = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
      sms.failing = true;
      const res = await startReset(PHONE);
      expect(res.status).toBe(202);
      expect(res.body).toEqual(STARTED);
      await new Promise((resolve) => setImmediate(resolve));
      expect(logged).toHaveBeenCalledTimes(1);
    });

    it('rejects a bad phone with PHONE_INVALID', async () => {
      expect((await startReset('12345')).body).toMatchObject({ code: 'PHONE_INVALID' });
      expect((await reset('12345', '123456')).body).toMatchObject({ code: 'PHONE_INVALID' });
    });
  });
});
