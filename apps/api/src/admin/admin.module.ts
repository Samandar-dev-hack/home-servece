import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/roles.guard';
import { MasterModule } from '../master/master.module';
import { AdminMastersService } from './admin-masters.service';
import { AdminOrdersService } from './admin-orders.service';
import { AdminServicesService } from './admin-services.service';
import { AdminUsersService } from './admin-users.service';
import { AdminController } from './admin.controller';

@Module({
  imports: [AuthModule, MasterModule],
  controllers: [AdminController],
  providers: [AdminMastersService, AdminOrdersService, AdminServicesService, AdminUsersService, RolesGuard],
})
export class AdminModule {}
