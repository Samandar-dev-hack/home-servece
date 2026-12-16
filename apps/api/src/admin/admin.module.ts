import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/roles.guard';
import { MasterModule } from '../master/master.module';
import { AdminMastersService } from './admin-masters.service';
import { AdminController } from './admin.controller';

@Module({
  imports: [AuthModule, MasterModule],
  controllers: [AdminController],
  providers: [AdminMastersService, RolesGuard],
})
export class AdminModule {}
