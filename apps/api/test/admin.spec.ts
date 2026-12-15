import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { createApp } from '../src/app.factory';
import { ensureAdmin } from '../src/admin/ensure-admin';
import { resetDb } from './helpers/db';
import { FakeSms, registerUser } from './helpers/sms';

const validCustomer = { phone: '+998901234567', password: 'parol12345', fullName: 'Ali Valiyev', role: 'CUSTOMER' };
const validMaster = { phone: '+998901112233', password: 'parol12345', fullName: 'Jasur Karimov', role: 'MASTER' };
const secondMaster = { phone: '+998903334455', password: 'parol12345', fullName: 'Bobur Aliyev', role: 'MASTER' };
const admin = { phone: '+998907770000', password: 'admin-parol-1', fullName: 'Admin' };
const FORBIDDEN_MESSAGE = "Bu sahifaga ruxsatingiz yo'q";

describe('admin', () => {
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

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('refuses anonymous and non-admin callers', async () => {
    const anonymous = await request(server).get('/api/admin/overview');
    expect(anonymous.status).toBe(401);
    expect(anonymous.body).toMatchObject({ code: 'UNAUTHENTICATED' });
    const customer = request.agent(server);
    await registerUser(customer, sms, validCustomer);
    const res = await customer.get('/api/admin/overview');
    expect(res.status).toBe(403);
    expect(res.body).toEqual({ code: 'FORBIDDEN', message: FORBIDDEN_MESSAGE });
  });

  it('refuses a master', async () => {
    const master = request.agent(server);
    await registerUser(master, sms, validMaster);
    const res = await master.get('/api/admin/overview');
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ code: 'FORBIDDEN', message: FORBIDDEN_MESSAGE });
  });

  it('counts customers, masters and pending masters for the admin', async () => {
    await registerUser(request(server), sms, validCustomer);
    await registerUser(request(server), sms, validMaster);
    await registerUser(request(server), sms, secondMaster);
    await prisma.masterProfile.updateMany({ where: { user: { phone: secondMaster.phone } }, data: { status: 'APPROVED' } });
    await ensureAdmin(prisma, admin);
    const agent = request.agent(server);
    await agent.post('/api/auth/login').send({ phone: admin.phone, password: admin.password });
    const res = await agent.get('/api/admin/overview');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ customers: 1, masters: 2, pendingMasters: 1 });
  });

  it('does not let registration create an admin', async () => {
    const res = await request(server).post('/api/auth/register/start').send({ ...validCustomer, role: 'ADMIN' });
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'ROLE_INVALID' });
    expect(await prisma.user.count({ where: { role: 'ADMIN' } })).toBe(0);
  });

  it('creates the admin once and never promotes an existing account', async () => {
    expect(await ensureAdmin(prisma, admin)).toBe('created');
    expect(await ensureAdmin(prisma, admin)).toBe('exists');
    expect(await prisma.user.count({ where: { role: 'ADMIN' } })).toBe(1);
    await registerUser(request(server), sms, validCustomer);
    await expect(ensureAdmin(prisma, { ...admin, phone: validCustomer.phone })).rejects.toThrow('Bu raqam boshqa hisobga tegishli');
    expect((await prisma.user.findUniqueOrThrow({ where: { phone: '+998901234567' } })).role).toBe('CUSTOMER');
  });

  it('keeps the password of an existing admin', async () => {
    await ensureAdmin(prisma, admin);
    expect(await ensureAdmin(prisma, { ...admin, password: 'boshqa-parol-9' })).toBe('exists');
    const agent = request.agent(server);
    expect((await agent.post('/api/auth/login').send({ phone: admin.phone, password: admin.password })).status).toBe(200);
    expect((await request(server).post('/api/auth/login').send({ phone: admin.phone, password: 'boshqa-parol-9' })).status).toBe(401);
  });

  it('normalises the phone and rejects bad input', async () => {
    expect(await ensureAdmin(prisma, { ...admin, phone: '90 777 00 00' })).toBe('created');
    expect((await prisma.user.findFirstOrThrow({ where: { role: 'ADMIN' } })).phone).toBe('+998907770000');
    await resetDb(prisma);
    await expect(ensureAdmin(prisma, { ...admin, phone: '12345' })).rejects.toThrow("Telefon raqam noto'g'ri");
    await expect(ensureAdmin(prisma, { ...admin, password: 'qisqa' })).rejects.toThrow('Parol kamida 8');
    await expect(ensureAdmin(prisma, { ...admin, password: 'ё'.repeat(40) })).rejects.toThrow('Parol juda uzun');
    await expect(ensureAdmin(prisma, { ...admin, fullName: ' ' })).rejects.toThrow('Ismingizni kiriting');
    expect(await prisma.user.count()).toBe(0);
  });
});
