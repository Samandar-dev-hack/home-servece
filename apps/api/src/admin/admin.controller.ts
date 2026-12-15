import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.service';

export type AdminOverview = { customers: number; masters: number; pendingMasters: number };

@Controller('admin')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('overview')
  async overview(): Promise<AdminOverview> {
    const [customers, masters, pendingMasters] = await Promise.all([
      this.prisma.user.count({ where: { role: 'CUSTOMER' } }),
      this.prisma.user.count({ where: { role: 'MASTER' } }),
      this.prisma.masterProfile.count({ where: { status: 'PENDING' } }),
    ]);
    return { customers, masters, pendingMasters };
  }
}
