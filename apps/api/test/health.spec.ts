import request from 'supertest';
import { createApp } from '../src/app.factory';

describe('GET /api/health', () => {
  it('returns ok', async () => {
    const app = await createApp();
    await app.init();
    const res = await request(app.getHttpServer()).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
    await app.close();
  });
  it('answers unknown routes in the common error shape', async () => {
    const app = await createApp();
    await app.init();
    const res = await request(app.getHttpServer()).get('/api/yoq-sahifa');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ message: 'Topilmadi' });
    await app.close();
  });
});
