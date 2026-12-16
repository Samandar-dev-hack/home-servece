import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { AddressesModule } from '../addresses/addresses.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/roles.guard';
import { OrderPhotosService } from './order-photos.service';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { photoBody } from './photo-body';

@Module({
  imports: [AuthModule, AddressesModule],
  controllers: [OrdersController],
  providers: [OrdersService, OrderPhotosService, RolesGuard],
})
export class OrdersModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(photoBody).forRoutes({ path: 'orders/:id/photos', method: RequestMethod.POST });
  }
}
