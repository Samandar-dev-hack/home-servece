import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { httpError } from '../common/http-errors';
import { isCoordinate } from '../common/parse';
import { geoLimit, GeoThrottlerGuard } from './geo-throttle.guard';
import { GeoService, ReversePlace } from './geo.service';

const COORDINATE = /^-?\d{1,3}(\.\d{1,20})?$/;
const LATITUDE_MAX = 90;
const LONGITUDE_MAX = 180;

function parseCoordinate(value: unknown, limit: number): number {
  const parsed = typeof value === 'string' && COORDINATE.test(value) ? Number(value) : Number.NaN;
  if (!isCoordinate(parsed, limit)) throw httpError('BAD_REQUEST');
  return parsed;
}

@Controller('geo')
@UseGuards(AuthGuard, RolesGuard, GeoThrottlerGuard)
@Roles('CUSTOMER')
export class GeoController {
  constructor(private readonly geo: GeoService) {}

  @Get('reverse')
  @Throttle({ default: { limit: geoLimit, ttl: 60_000 } })
  reverse(@Query('lat') lat: unknown, @Query('lon') lon: unknown): Promise<ReversePlace> {
    return this.geo.reverse(parseCoordinate(lat, LATITUDE_MAX), parseCoordinate(lon, LONGITUDE_MAX));
  }
}
