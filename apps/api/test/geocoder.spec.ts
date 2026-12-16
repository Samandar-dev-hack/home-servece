import { AddressInfo } from 'node:net';
import { createServer, IncomingMessage, Server } from 'node:http';
import { NominatimGeocoder } from '../src/geo/geocoder';

type Seen = { url: string; userAgent: string | undefined; at: number };

describe('Nominatim geocoder', () => {
  let server: Server;
  let seen: Seen[] = [];
  let answer: { status: number; body: string } = { status: 200, body: '{}' };
  let previousUrl: string | undefined;
  const geocoder = new NominatimGeocoder();

  beforeAll(async () => {
    server = createServer((req: IncomingMessage, res) => {
      seen.push({ url: req.url ?? '', userAgent: req.headers['user-agent'], at: Date.now() });
      res.writeHead(answer.status, { 'Content-Type': 'application/json' });
      res.end(answer.body);
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    previousUrl = process.env.GEOCODER_URL;
    process.env.GEOCODER_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  beforeEach(() => {
    seen = [];
    answer = { status: 200, body: '{}' };
  });

  afterAll(async () => {
    process.env.GEOCODER_URL = previousUrl;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('asks the reverse endpoint in Uzbek with our User-Agent and returns the text parts of the address', async () => {
    answer = {
      status: 200,
      body: JSON.stringify({
        place_id: 1,
        address: { road: 'Navoiy', house_number: '5', district: 'Olmazor tumani', bad: 7 },
      }),
    };
    const address = await geocoder.reverse(41.3112, 69.2797);
    expect(address).toEqual({ road: 'Navoiy', house_number: '5', district: 'Olmazor tumani' });
    expect(seen).toHaveLength(1);
    const url = new URL(seen[0].url, 'http://x');
    expect(url.pathname).toBe('/reverse');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      format: 'jsonv2',
      lat: '41.3112',
      lon: '69.2797',
      zoom: '18',
      addressdetails: '1',
      'accept-language': 'uz',
    });
    expect(seen[0].userAgent).toBe('HomeService/0.1 (+https://github.com/Samandar-dev-hack/home-servece)');
  });

  it('refuses at once instead of growing the queue when five lookups are already waiting', async () => {
    const calls = Array.from({ length: 6 }, (_, index) => geocoder.reverse(41.3 + index / 1000, 69.2));
    await expect(calls[5]).rejects.toThrow('Geocoder queue is full');
    await Promise.all(calls.slice(0, 5));
    expect(seen).toHaveLength(5);
  }, 15000);

  it('returns an empty address when Nominatim cannot geocode the point', async () => {
    answer = { status: 200, body: JSON.stringify({ error: 'Unable to geocode' }) };
    await expect(geocoder.reverse(0, 0)).resolves.toEqual({});
  });

  it('fails on a non-200 answer or a broken body', async () => {
    answer = { status: 503, body: '{}' };
    await expect(geocoder.reverse(41.3, 69.2)).rejects.toThrow();
    answer = { status: 200, body: 'not json' };
    await expect(geocoder.reverse(41.3, 69.2)).rejects.toThrow();
  });

  it('sends at most one request per second, even when asked in parallel', async () => {
    await Promise.all([
      geocoder.reverse(41.1, 69.1),
      geocoder.reverse(41.2, 69.2),
      geocoder.reverse(41.3, 69.3),
    ]);
    expect(seen).toHaveLength(3);
    expect(seen[1].at - seen[0].at).toBeGreaterThanOrEqual(990);
    expect(seen[2].at - seen[1].at).toBeGreaterThanOrEqual(990);
  });
});
