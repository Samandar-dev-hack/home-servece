import { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { createApp } from '../src/app.factory';
import { GEOCODER, GeoAddress, Geocoder } from '../src/geo/geocoder';
import { resetDb } from './helpers/db';
import { customerA, customerB, masterA, signedIn } from './helpers/auth';

type Agent = ReturnType<typeof request.agent>;

const YUNUSOBOD = {
  house_number: '1',
  road: "Amir Temur shoh ko'chasi",
  neighbourhood: 'Yunusobod-4',
  suburb: 'Yunusobod',
  district: 'Yunusobod Tumani',
  city: 'Toshkent',
};
const CHILONZOR = {
  house_number: '3',
  locality: 'Chilonzor 9 kvartal',
  neighbourhood: 'Chilonzor-9',
  suburb: 'Chilonzor',
  district: 'Chilonzor Tumani',
  city: 'Toshkent',
};
const SERGELI = {
  house_number: '3',
  locality: "Sirg'ali 8A daxasi",
  quarter: 'Sergeli-8А',
  district: 'Sergeli tumani',
  city: 'Toshkent',
};
const ONLY_DISTRICT = { district: 'Yunusobod Tumani', city: 'Qashqar mahalla' };

function installFake(app: INestApplication) {
  const state = {
    calls: [] as Array<[number, number]>,
    reply: (_lat: number, _lon: number): Promise<GeoAddress> => Promise.resolve({}),
  };
  const geocoder = app.get<Geocoder>(GEOCODER);
  jest.spyOn(geocoder, 'reverse').mockImplementation((lat, lon) => {
    state.calls.push([lat, lon]);
    return state.reply(lat, lon);
  });
  return state;
}

describe('geo reverse', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;
  let agent: Agent;
  let fake: ReturnType<typeof installFake>;
  let previousLimit: string | undefined;
  const ids: Record<string, number> = {};
  const prisma = new PrismaClient();

  beforeAll(async () => {
    previousLimit = process.env.GEO_THROTTLE_LIMIT;
    process.env.GEO_THROTTLE_LIMIT = '1000';
    app = await createApp();
    await app.init();
    server = app.getHttpServer();
    fake = installFake(app);
    await resetDb(prisma);
    agent = (await signedIn(server, customerA)).agent;
    for (const d of await prisma.district.findMany()) ids[d.slug] = d.id;
  });

  beforeEach(() => {
    fake.calls.length = 0;
    fake.reply = () => Promise.resolve({});
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
    if (previousLimit === undefined) delete process.env.GEO_THROTTLE_LIMIT;
    else process.env.GEO_THROTTLE_LIMIT = previousLimit;
  });

  it('turns each real Tashkent answer into our district and street, never the house number', async () => {
    const cases: Array<[number, GeoAddress, string, string | null]> = [
      [41.3656, YUNUSOBOD, 'yunusobod', "Amir Temur shoh ko'chasi"],
      [41.2856, CHILONZOR, 'chilonzor', 'Chilonzor 9 kvartal'],
      [41.2251, SERGELI, 'sergeli', "Sirg'ali 8A daxasi"],
      [41.3801, ONLY_DISTRICT, 'yunusobod', null],
    ];
    for (const [lat, address, slug, street] of cases) {
      fake.reply = () => Promise.resolve(address);
      const res = await agent.get('/api/geo/reverse').query({ lat: String(lat), lon: '69.2875' });
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ districtId: ids[slug], street, source: 'osm' });
    }
    expect(fake.calls).toHaveLength(4);
  });

  it('answers null for a district outside our list and for an empty answer', async () => {
    fake.reply = () =>
      Promise.resolve({
        road: 'Toshkent halqa yo‘li',
        district: 'Zangiota tumani',
        county: 'Toshkent viloyati',
      });
    const outside = await agent.get('/api/geo/reverse?lat=41.1001&lon=69.1001');
    expect(outside.status).toBe(200);
    expect(outside.body).toEqual({ districtId: null, street: 'Toshkent halqa yo‘li', source: 'osm' });
    fake.reply = () => Promise.resolve({});
    const empty = await agent.get('/api/geo/reverse?lat=0&lon=0');
    expect(empty.body).toEqual({ districtId: null, street: null, source: 'osm' });
  });

  it('cuts a long street to 120 characters', async () => {
    fake.reply = () => Promise.resolve({ road: `  ${'x'.repeat(150)}  `, district: 'Olmazor tumani' });
    const res = await agent.get('/api/geo/reverse?lat=41.3501&lon=69.2101');
    expect(res.body).toEqual({ districtId: ids.olmazor, street: 'x'.repeat(120), source: 'osm' });
  });

  it('asks the geocoder with coordinates rounded to 4 decimals and serves repeats from the cache', async () => {
    fake.reply = () => Promise.resolve(YUNUSOBOD);
    const first = await agent.get('/api/geo/reverse?lat=41.311151234&lon=69.279712');
    const second = await agent.get('/api/geo/reverse?lat=41.31116&lon=69.27971');
    expect(first.status).toBe(200);
    expect(second.body).toEqual(first.body);
    expect(fake.calls).toEqual([[41.3112, 69.2797]]);
  });

  it('asks the geocoder once when two people locate the same spot at the same time', async () => {
    const waiting: Array<(value: GeoAddress) => void> = [];
    const release = (value: GeoAddress) => waiting.splice(0).forEach((resolve) => resolve(value));
    fake.reply = () => new Promise<GeoAddress>((resolve) => waiting.push(resolve));
    const first = agent.get('/api/geo/reverse?lat=41.3999&lon=69.3999').then((res) => res);
    const second = agent.get('/api/geo/reverse?lat=41.39991&lon=69.39989').then((res) => res);
    await new Promise((resolve) => setTimeout(resolve, 150));
    release({ district: 'Yunusobod tumani', road: 'Bodomzor' });
    const [a, b] = await Promise.all([first, second]);
    expect(a.status).toBe(200);
    expect(b.body).toEqual(a.body);
    expect(fake.calls).toHaveLength(1);
  });

  it('answers 502 GEO_UNAVAILABLE when the geocoder fails and does not cache the failure', async () => {
    fake.reply = () => Promise.reject(new Error('timeout'));
    const failed = await agent.get('/api/geo/reverse?lat=41.2001&lon=69.2001');
    expect(failed.status).toBe(502);
    expect(failed.body).toEqual({
      code: 'GEO_UNAVAILABLE',
      message: "Manzilni aniqlab bo'lmadi. Qo'lda kiriting",
    });
    fake.reply = () => Promise.resolve(CHILONZOR);
    const retried = await agent.get('/api/geo/reverse?lat=41.2001&lon=69.2001');
    expect(retried.status).toBe(200);
    expect(retried.body).toEqual({ districtId: ids.chilonzor, street: 'Chilonzor 9 kvartal', source: 'osm' });
    expect(fake.calls).toHaveLength(2);
  });

  it('rejects missing or invalid coordinates with BAD_REQUEST', async () => {
    const queries = [
      '',
      '?lat=41.3',
      '?lon=69.2',
      '?lat=abc&lon=69.2',
      '?lat=&lon=69.2',
      '?lat=91&lon=69.2',
      '?lat=-90.5&lon=69.2',
      '?lat=41.3&lon=180.01',
      '?lat=41.3&lon=-181',
      '?lat=1e1&lon=69.2',
      '?lat=NaN&lon=69.2',
      '?lat=Infinity&lon=69.2',
      '?lat=41.3&lat=41.4&lon=69.2',
      '?lat=0x10&lon=69.2',
      '?lat=41.3abc&lon=69.2',
    ];
    for (const query of queries) {
      const res = await agent.get(`/api/geo/reverse${query}`);
      expect({ query, status: res.status, body: res.body }).toEqual({
        query,
        status: 400,
        body: {
          code: 'BAD_REQUEST',
          message: "So'rov noto'g'ri tuzilgan. Sahifani yangilab, qayta urinib ko'ring",
        },
      });
    }
    const edges = await agent.get('/api/geo/reverse?lat=-90&lon=180');
    expect(edges.status).toBe(200);
    expect(fake.calls).toEqual([[-90, 180]]);
  });

  it('refuses anonymous callers and non-customers', async () => {
    const anonymous = await request(server).get('/api/geo/reverse?lat=41.3&lon=69.2');
    expect(anonymous.status).toBe(401);
    expect(anonymous.body).toMatchObject({ code: 'UNAUTHENTICATED' });
    const master = await signedIn(server, masterA);
    const forbidden = await master.agent.get('/api/geo/reverse?lat=41.3&lon=69.2');
    expect(forbidden.status).toBe(403);
    expect(forbidden.body).toMatchObject({ code: 'FORBIDDEN' });
    expect(fake.calls).toHaveLength(0);
  });
});

describe('geo reverse throttling', () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication['getHttpServer']>;
  let previousLimit: string | undefined;
  const prisma = new PrismaClient();

  beforeAll(async () => {
    previousLimit = process.env.GEO_THROTTLE_LIMIT;
    delete process.env.GEO_THROTTLE_LIMIT;
    app = await createApp();
    await app.init();
    server = app.getHttpServer();
    installFake(app);
    await resetDb(prisma);
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
    if (previousLimit !== undefined) process.env.GEO_THROTTLE_LIMIT = previousLimit;
  });

  it('allows 20 lookups a minute per customer, then answers TOO_MANY_ATTEMPTS', async () => {
    const a = await signedIn(server, customerA);
    for (let i = 0; i < 20; i += 1) {
      const res = await a.agent.get('/api/geo/reverse?lat=41.3&lon=69.2');
      expect(res.status).toBe(200);
    }
    const over = await a.agent.get('/api/geo/reverse?lat=41.3&lon=69.2');
    expect(over.status).toBe(429);
    expect(over.body).toEqual({
      code: 'TOO_MANY_ATTEMPTS',
      message: "Juda ko'p urinish. Bir daqiqadan keyin qayta urinib ko'ring",
    });
    const b = await signedIn(server, customerB);
    expect((await b.agent.get('/api/geo/reverse?lat=41.3&lon=69.2')).status).toBe(200);
  });
});
