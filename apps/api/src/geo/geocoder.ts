import { Injectable } from '@nestjs/common';
import { asRecord } from '../common/parse';

export type GeoAddress = Record<string, string>;

export interface Geocoder {
  reverse(lat: number, lon: number): Promise<GeoAddress>;
}

export const GEOCODER = Symbol('GEOCODER');

const DEFAULT_URL = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'HomeService/0.1 (+https://github.com/Samandar-dev-hack/home-servece)';
const TIMEOUT_MS = 6000;
const MIN_GAP_MS = 1000;
const MAX_WAITING = 5;

let queue: Promise<unknown> = Promise.resolve();
let lastSentAt = 0;
let waiting = 0;

function oneAtATime<T>(task: () => Promise<T>): Promise<T> {
  if (waiting >= MAX_WAITING) return Promise.reject(new Error('Geocoder queue is full'));
  waiting += 1;
  const run = queue.then(async () => {
    waiting -= 1;
    const wait = lastSentAt + MIN_GAP_MS - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastSentAt = Date.now();
    return task();
  });
  queue = run.catch(() => undefined);
  return run;
}

function textParts(value: unknown): GeoAddress {
  const parts: GeoAddress = {};
  for (const [key, part] of Object.entries(asRecord(value))) {
    if (typeof part === 'string') parts[key] = part;
  }
  return parts;
}

@Injectable()
export class NominatimGeocoder implements Geocoder {
  reverse(lat: number, lon: number): Promise<GeoAddress> {
    return oneAtATime(async () => {
      const params = new URLSearchParams({
        format: 'jsonv2',
        lat: String(lat),
        lon: String(lon),
        zoom: '18',
        addressdetails: '1',
        'accept-language': 'uz',
      });
      const res = await fetch(`${process.env.GEOCODER_URL ?? DEFAULT_URL}/reverse?${params}`, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.status !== 200) throw new Error(`Geocoder answered ${res.status}`);
      const body: unknown = await res.json();
      return textParts(asRecord(body).address);
    });
  }
}
