import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { createApp } from '../src/app.factory';
import { resetDb } from './helpers/db';
import { FakeEmail, registerUser } from './helpers/email';

const valid = { email: 'ali@example.com', phone: '90 123 45 67', password: 'parol12345', fullName: 'Ali Valiyev', role: 'CUSTOMER' };
const EMAIL_MESSAGE = "Email noto'g'ri. Namuna: ism@gmail.com";
const SHORT_PASSWORD = "Parol kamida 8 ta belgidan iborat bo'lsin";
const PHONE_MESSAGE = "Telefon raqam noto'g'ri. Namuna: +998 90 123 45 67";
const BAD_CREDENTIALS = "Email yoki parol noto'g'ri";
const BAD_REQUEST = "So'rov noto'g'ri tuzilgan. Sahifani yangilab, qayta urinib ko'ring";

describe('auth', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;
  let agent: ReturnType<typeof request.agent>;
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
    agent = request.agent(server);
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('registers a customer and opens a session', async () => {
    const res = await registerUser(agent, mail, valid);
    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({
      id: 1,
      email: 'ali@example.com',
      phone: '+998901234567',
      fullName: 'Ali Valiyev',
      role: 'CUSTOMER',
      masterStatus: null,
    });
    expect(res.headers['set-cookie'][0]).toMatch(/^hs_session=.+; .*HttpOnly.*SameSite=Lax/i);
    const me = (await agent.get('/api/auth/me')).body.user;
    expect(me).toMatchObject({ email: 'ali@example.com', phone: '+998901234567' });
  });

  it('keeps the email in lower case without spaces and sends the code there', async () => {
    const res = await registerUser(agent, mail, { ...valid, email: '  Ali@Example.COM ' });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('ali@example.com');
    expect(mail.sent.map((m) => m.to)).toEqual(['ali@example.com']);
    expect((await prisma.user.findFirstOrThrow()).email).toBe('ali@example.com');
  });

  it('sets the session cookie with exactly the agreed attributes', async () => {
    const res = await registerUser(agent, mail, valid);
    const attributes: string[] = res.headers['set-cookie'][0]
      .split('; ')
      .slice(1)
      .map((a: string) => a.toLowerCase());
    expect(attributes).toEqual(expect.arrayContaining(['path=/', 'max-age=604800', 'httponly', 'samesite=lax']));
    expect(attributes).not.toContain('secure');
    expect(attributes.filter((a) => !a.startsWith('expires='))).toHaveLength(4);
  });

  it('marks the cookie Secure only in production', async () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const res = await registerUser(agent, mail, valid);
      expect(res.headers['set-cookie'][0]).toMatch(/; Secure/i);
    } finally {
      process.env.NODE_ENV = previous;
    }
  });

  it('registers a master as PENDING', async () => {
    const res = await registerUser(agent, mail, { ...valid, role: 'MASTER' });
    expect(res.body.user.masterStatus).toBe('PENDING');
  });

  it('never stores or returns the password', async () => {
    const start = await agent.post('/api/auth/register/start').send(valid);
    expect(JSON.stringify(start.body)).not.toMatch(/parol12345|passwordHash/);
    const pending = await prisma.emailCode.findFirstOrThrow();
    expect(JSON.stringify(pending)).not.toContain('parol12345');
    const res = await agent.post('/api/auth/register/verify').send({ email: valid.email, code: mail.lastCode(valid.email) });
    expect(JSON.stringify(res.body)).not.toMatch(/parol12345|passwordHash/);
    const row = await prisma.user.findFirstOrThrow();
    expect(row.passwordHash).not.toContain('parol12345');
  });

  it.each([
    [{ email: 'ali' }, 'EMAIL_INVALID', EMAIL_MESSAGE],
    [{ email: 'ali@example' }, 'EMAIL_INVALID', EMAIL_MESSAGE],
    [{ email: 'ali @example.com' }, 'EMAIL_INVALID', EMAIL_MESSAGE],
    [{ email: `${'a'.repeat(243)}@example.com` }, 'EMAIL_INVALID', EMAIL_MESSAGE],
    [{ email: '+998901234567' }, 'EMAIL_INVALID', EMAIL_MESSAGE],
    [{ email: 12345 }, 'EMAIL_INVALID', EMAIL_MESSAGE],
    [{ phone: '+7 901 234 56 78' }, 'PHONE_INVALID', PHONE_MESSAGE],
    [{ phone: 'ali@example.com' }, 'PHONE_INVALID', PHONE_MESSAGE],
    [{ fullName: ' ' }, 'NAME_INVALID', 'Ismingizni kiriting'],
    [{ fullName: 'A' }, 'NAME_INVALID', 'Ismingizni kiriting'],
    [{ fullName: 'A'.repeat(81) }, 'NAME_INVALID', 'Ismingizni kiriting'],
    [{ password: '1234567' }, 'PASSWORD_SHORT', SHORT_PASSWORD],
    [{ password: 'я'.repeat(37) }, 'PASSWORD_LONG', 'Parol juda uzun'],
    [{ password: 'a'.repeat(73) }, 'PASSWORD_LONG', 'Parol juda uzun'],
    [{ role: 'ADMIN' }, 'ROLE_INVALID', "Rol noto'g'ri"],
    [{ role: 'BOSS' }, 'ROLE_INVALID', "Rol noto'g'ri"],
  ])('rejects %j', async (patch, code, message) => {
    const res = await agent.post('/api/auth/register/start').send({ ...valid, ...patch });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code });
    expect(res.body).toMatchObject({ message });
    expect(await prisma.user.count()).toBe(0);
    expect(await prisma.emailCode.count()).toBe(0);
    expect(mail.sent).toHaveLength(0);
  });

  it.each([
    ['email', 'EMAIL_INVALID'],
    ['phone', 'PHONE_INVALID'],
    ['fullName', 'NAME_INVALID'],
    ['password', 'PASSWORD_SHORT'],
    ['role', 'ROLE_INVALID'],
  ])('answers a missing %s with %s', async (field, code) => {
    const body: Record<string, string> = { ...valid };
    delete body[field];
    const res = await agent.post('/api/auth/register/start').send(body);
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code });
  });

  it('answers a body that is not an object with EMAIL_INVALID', async () => {
    const res = await agent.post('/api/auth/register/start').send([valid]);
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'EMAIL_INVALID' });
  });

  it('accepts a 72-byte password and rejects a non-string one', async () => {
    const ok = await registerUser(agent, mail, { ...valid, password: 'я'.repeat(36) });
    expect(ok.status).toBe(201);
    const res = await request(server)
      .post('/api/auth/register/start')
      .send({ ...valid, email: 'vali@example.com', password: 12345678 });
    expect(res.body).toMatchObject({ code: 'PASSWORD_SHORT' });
  });

  it('answers a malformed JSON body in the common error shape', async () => {
    for (const path of ['register/start', 'register/verify', 'password/start', 'password/reset']) {
      const res = await request(server).post(`/api/auth/${path}`).set('Content-Type', 'application/json').send('{"email":');
      expect(res.status).toBe(400);
      expect(res.body).toEqual({ code: 'BAD_REQUEST', message: BAD_REQUEST });
    }
  });

  it('rejects an email that is already registered, in any spelling', async () => {
    await registerUser(agent, mail, valid);
    const res = await request(server)
      .post('/api/auth/register/start')
      .send({ ...valid, email: ' ALI@example.Com', phone: '90 111 22 33' });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ code: 'EMAIL_TAKEN', message: "Bu email ro'yxatdan o'tgan" });
    expect(await prisma.user.count()).toBe(1);
    expect(mail.sent).toHaveLength(1);
  });

  it('lets two accounts share one contact phone', async () => {
    expect((await registerUser(request(server), mail, valid)).status).toBe(201);
    const second = await registerUser(request(server), mail, { ...valid, email: 'vali@example.com', fullName: 'Vali Aliyev' });
    expect(second.status).toBe(201);
    expect(second.body.user).toMatchObject({ email: 'vali@example.com', phone: '+998901234567' });
    expect(await prisma.user.count({ where: { phone: '+998901234567' } })).toBe(2);
  });

  it('logs in with the email and the right password and gives one message for every wrong pair', async () => {
    await registerUser(request(server), mail, valid);
    const ok = await agent.post('/api/auth/login').send({ email: ' ALI@Example.com ', password: 'parol12345' });
    expect(ok.status).toBe(200);
    expect(ok.body.user).toMatchObject({ email: 'ali@example.com', phone: '+998901234567', role: 'CUSTOMER' });
    const bodies = [
      { email: 'ali@example.com', password: 'xato-parol' },
      { email: 'vali@example.com', password: 'parol12345' },
      { email: 'abc', password: 'parol12345' },
      { email: '+998901234567', password: 'parol12345' },
      { phone: '+998901234567', password: 'parol12345' },
      { phone: '90 123 45 67', password: 'parol12345' },
      { email: 'ali@example.com', password: 'parol12345' + 'x'.repeat(70) },
      { email: 'ali@example.com', password: 12345678 },
      { email: 'ali@example.com' },
      {},
    ];
    for (const body of bodies) {
      const res = await request(server).post('/api/auth/login').send(body);
      expect(res.status).toBe(401);
      expect(res.body).toEqual({ code: 'BAD_CREDENTIALS', message: BAD_CREDENTIALS });
    }
  });

  it('checks a password hash for an unknown or malformed email as well', async () => {
    await registerUser(request(server), mail, valid);
    const compare = jest.spyOn(bcrypt, 'compare');
    try {
      for (const body of [
        { email: 'ali@example.com', password: 'xato-parol' },
        { email: 'vali@example.com', password: 'xato-parol' },
        { email: 'abc', password: 'xato-parol' },
        { phone: '+998901234567', password: 'xato-parol' },
      ]) {
        compare.mockClear();
        expect((await request(server).post('/api/auth/login').send(body)).status).toBe(401);
        expect(compare).toHaveBeenCalledTimes(1);
      }
    } finally {
      compare.mockRestore();
    }
  });

  it('answers a malformed JSON body on login in the common error shape', async () => {
    const res = await request(server).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 'BAD_REQUEST', message: BAD_REQUEST });
  });

  it('closes the session on logout and when the user is deleted', async () => {
    await registerUser(agent, mail, valid);
    expect((await agent.post('/api/auth/logout')).status).toBe(204);
    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.status).toBe(401);
    expect(afterLogout.body).toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(afterLogout.body).toMatchObject({ message: 'Avval tizimga kiring' });
    expect((await agent.post('/api/auth/login').send({ email: valid.email, password: valid.password })).status).toBe(200);
    expect((await agent.get('/api/auth/me')).status).toBe(200);
    await prisma.user.deleteMany();
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });

  it('rejects an old cookie after the user is deleted, even from a plain request', async () => {
    const res = await registerUser(agent, mail, valid);
    const cookie = res.headers['set-cookie'][0].split(';')[0];
    expect((await request(server).get('/api/auth/me').set('Cookie', cookie)).status).toBe(200);
    await prisma.user.deleteMany();
    const after = await request(server).get('/api/auth/me').set('Cookie', cookie);
    expect(after.status).toBe(401);
    expect(after.body).toMatchObject({ code: 'UNAUTHENTICATED' });
  });

  it('rejects a missing, forged or garbage cookie', async () => {
    expect((await request(server).get('/api/auth/me')).status).toBe(401);
    for (const cookie of ['hs_session=abc', 'hs_session=a.b.c', 'hs_session=']) {
      const res = await request(server).get('/api/auth/me').set('Cookie', cookie);
      expect(res.status).toBe(401);
      expect(res.body).toEqual({ code: 'UNAUTHENTICATED', message: 'Avval tizimga kiring' });
    }
  });

  it('rejects a validly signed token whose session version is missing or stale', async () => {
    await registerUser(agent, mail, valid);
    const jwt = new JwtService({ secret: process.env.JWT_SECRET, signOptions: { algorithm: 'HS256' } });
    const tokens = [await jwt.signAsync({ sub: 1, role: 'CUSTOMER' }), await jwt.signAsync({ sub: 1, role: 'CUSTOMER', sv: 1 })];
    for (const token of tokens) {
      const res = await request(server).get('/api/auth/me').set('Cookie', `hs_session=${token}`);
      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({ code: 'UNAUTHENTICATED' });
    }
    const current = await jwt.signAsync({ sub: 1, role: 'CUSTOMER', sv: 0 });
    expect((await request(server).get('/api/auth/me').set('Cookie', `hs_session=${current}`)).status).toBe(200);
  });

  it('shows a changed master status on the next request', async () => {
    await registerUser(agent, mail, { ...valid, role: 'MASTER' });
    await prisma.masterProfile.updateMany({ data: { status: 'APPROVED' } });
    expect((await agent.get('/api/auth/me')).body.user.masterStatus).toBe('APPROVED');
  });

  it('takes the role from the database, not from the cookie', async () => {
    await registerUser(agent, mail, valid);
    await prisma.user.updateMany({ data: { role: 'ADMIN' } });
    expect((await agent.get('/api/auth/me')).body.user.role).toBe('ADMIN');
  });
});
