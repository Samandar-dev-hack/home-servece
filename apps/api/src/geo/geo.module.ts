import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/roles.guard';
import { GeoThrottlerGuard } from './geo-throttle.guard';
import { GeoController } from './geo.controller';
import { GeoService } from './geo.service';
import { GEOCODER, NominatimGeocoder } from './geocoder';

@Module({
  imports: [AuthModule],
  controllers: [GeoController],
  providers: [GeoService, RolesGuard, GeoThrottlerGuard, { provide: GEOCODER, useClass: NominatimGeocoder }],
})
export class GeoModule {}
