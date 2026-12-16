import { Inject, Injectable } from '@nestjs/common';
import { orderError } from '../orders/order.errors';
import { PrismaService } from '../prisma/prisma.service';
import { GEOCODER, GeoAddress, Geocoder, GeoSource } from './geocoder';
import { matchDistrict, pickStreet } from './place-match';

export type ReversePlace = { districtId: number | null; street: string | null; source: GeoSource };

const CACHE_MAX = 500;
const DECIMALS = 4;

@Injectable()
export class GeoService {
  private readonly cache = new Map<string, ReversePlace>();
  private readonly pending = new Map<string, Promise<ReversePlace>>();

  constructor(
    @Inject(GEOCODER) private readonly geocoder: Geocoder,
    private readonly prisma: PrismaService,
  ) {}

  async reverse(lat: number, lon: number): Promise<ReversePlace> {
    const roundedLat = Number(lat.toFixed(DECIMALS));
    const roundedLon = Number(lon.toFixed(DECIMALS));
    const key = `${roundedLat},${roundedLon}`;
    const cached = this.cache.get(key);
    if (cached) return cached;
    const inFlight = this.pending.get(key);
    if (inFlight) return inFlight;
    const lookup = this.lookup(key, roundedLat, roundedLon).finally(() => this.pending.delete(key));
    this.pending.set(key, lookup);
    return lookup;
  }

  private async lookup(key: string, roundedLat: number, roundedLon: number): Promise<ReversePlace> {
    let address: GeoAddress;
    try {
      address = await this.geocoder.reverse(roundedLat, roundedLon);
    } catch {
      throw orderError('GEO_UNAVAILABLE');
    }
    const place: ReversePlace = {
      districtId: await this.districtId(matchDistrict(address)),
      street: pickStreet(address),
      source: this.geocoder.source,
    };
    this.remember(key, place);
    return place;
  }

  private async districtId(slug: string | null): Promise<number | null> {
    if (!slug) return null;
    const district = await this.prisma.district.findUnique({ where: { slug }, select: { id: true } });
    return district?.id ?? null;
  }

  private remember(key: string, place: ReversePlace): void {
    this.cache.set(key, place);
    if (this.cache.size <= CACHE_MAX) return;
    const oldest = this.cache.keys().next().value;
    if (oldest !== undefined) this.cache.delete(oldest);
  }
}
