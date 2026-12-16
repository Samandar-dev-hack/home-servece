import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { LATITUDE_MAX, LONGITUDE_MAX, parseQueryCoordinate } from '../common/parse';
import { geoLimit, GeoThrottlerGuard } from './geo-throttle.guard';
import { GeoService, ReversePlace } from './geo.service';

@Controller('geo')
@UseGuards(AuthGuard, RolesGuard, GeoThrottlerGuard)
@Roles('CUSTOMER')
export class GeoController {
  constructor(private readonly geo: GeoService) {}

  @Get('reverse')
  @Throttle({ default: { limit: geoLimit, ttl: 60_000 } })
  reverse(@Query('lat') lat: unknown, @Query('lon') lon: unknown): Promise<ReversePlace> {
    return this.geo.reverse(parseQueryCoordinate(lat, LATITUDE_MAX), parseQueryCoordinate(lon, LONGITUDE_MAX));
  }
}
