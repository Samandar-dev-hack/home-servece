import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createApp } from '../src/app.factory';
import { FakeEmail } from './helpers/email';

describe('throttling', () => {
  let app: INestApplication;
  let previousLimit: string | undefined;

  beforeAll(async () => {
    previousLimit = process.env.THROTTLE_LIMIT;
    process.env.THROTTLE_LIMIT = '5';
    app = await createApp({ emailSender: new FakeEmail() });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (previousLimit === undefined) delete process.env.THROTTLE_LIMIT;
    else process.env.THROTTLE_LIMIT = previousLimit;
  });

  it('answers the 6th login from one address with 429', async () => {
    const server = app.getHttpServer();
    for (let i = 0; i < 5; i++) {
      const res = await request(server).post('/api/auth/login').send({ email: 'ali@example.com', password: 'x' });
      expect(res.status).toBe(401);
    }
    const res = await request(server).post('/api/auth/login').send({ email: 'ali@example.com', password: 'x' });
    expect(res.status).toBe(429);
    expect(res.body).toEqual({
      code: 'TOO_MANY_ATTEMPTS',
      message: "Juda ko'p urinish. Bir daqiqadan keyin qayta urinib ko'ring",
    });
  });

  it.each(['register/start', 'register/verify', 'password/start', 'password/reset'])('throttles %s as well', async (path) => {
    const server = app.getHttpServer();
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await request(server).post(`/api/auth/${path}`).send({})).status);
    expect(statuses.slice(0, 5)).toEqual([400, 400, 400, 400, 400]);
    expect(statuses[5]).toBe(429);
  });

  it('does not throttle health or me', async () => {
    const server = app.getHttpServer();
    for (let i = 0; i < 8; i++) expect((await request(server).get('/api/health')).status).toBe(200);
    for (let i = 0; i < 8; i++) expect((await request(server).get('/api/auth/me')).status).toBe(401);
  });
});
