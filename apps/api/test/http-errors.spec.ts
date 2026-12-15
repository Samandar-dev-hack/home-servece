import { ArgumentsHost, HttpException, INestApplication, Logger } from '@nestjs/common';
import request from 'supertest';
import { createApp } from '../src/app.factory';
import { ErrorFilter } from '../src/error.filter';

const BAD_REQUEST = { code: 'BAD_REQUEST', message: "So'rov noto'g'ri tuzilgan. Sahifani yangilab, qayta urinib ko'ring" };
const TOO_LARGE = { code: 'PAYLOAD_TOO_LARGE', message: "Yuborilgan ma'lumot juda katta" };
const INTERNAL = { code: 'INTERNAL', message: 'Serverda xato yuz berdi' };

function run(exception: unknown) {
  const json = jest.fn();
  const status = jest.fn(() => ({ json }));
  const host = { switchToHttp: () => ({ getResponse: () => ({ status }) }) } as unknown as ArgumentsHost;
  new ErrorFilter().catch(exception, host);
  return { status, json };
}

describe('body parser errors', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createApp();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers a malformed JSON body with BAD_REQUEST on any route', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"a":');
    expect(res.status).toBe(400);
    expect(res.body).toEqual(BAD_REQUEST);
  });

  it('answers an oversized JSON body with 413 PAYLOAD_TOO_LARGE', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ filler: 'x'.repeat(200_000) }));
    expect(res.status).toBe(413);
    expect(res.body).toEqual(TOO_LARGE);
  });

  it('answers an unsupported charset with 400 BAD_REQUEST, not 500', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/health')
      .set('Content-Type', 'application/json; charset=koi8-r')
      .send('{}');
    expect(res.status).toBe(400);
    expect(res.body).toEqual(BAD_REQUEST);
  });
});

describe('ErrorFilter', () => {
  it('answers an untyped 4xx HttpException in Uzbek and keeps its status', () => {
    const { status, json } = run(new HttpException('Method Not Allowed', 405));
    expect(status).toHaveBeenCalledWith(405);
    expect(json).toHaveBeenCalledWith(BAD_REQUEST);
  });

  it('keeps NOT_FOUND for an untyped 404', () => {
    const { status, json } = run(new HttpException('Cannot GET /x', 404));
    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith({ code: 'NOT_FOUND', message: 'Topilmadi' });
  });

  it('logs an untyped 5xx HttpException and answers 500 INTERNAL', () => {
    const logged = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { status, json } = run(new HttpException('Bad Gateway', 502));
    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith(INTERNAL);
    expect(logged).toHaveBeenCalledTimes(1);
    logged.mockRestore();
  });
});
