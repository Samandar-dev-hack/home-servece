import { Controller, Get, Header, HttpCode, Param, Post, Query, StreamableFile, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { parseId } from '../common/parse';
import { MasterDocumentsService } from '../master/master-documents.service';
import { AdminMasterView } from '../master/master.view';
import { PrismaService } from '../prisma/prisma.service';
import { AdminMastersService, parseMasterStatus } from './admin-masters.service';

export type AdminOverview = { customers: number; masters: number; pendingMasters: number };

@Controller('admin')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly masters: AdminMastersService,
    private readonly documents: MasterDocumentsService,
  ) {}

  @Get('overview')
  async overview(): Promise<AdminOverview> {
    const [customers, masters, pendingMasters] = await Promise.all([
      this.prisma.user.count({ where: { role: 'CUSTOMER' } }),
      this.prisma.user.count({ where: { role: 'MASTER' } }),
      this.prisma.masterProfile.count({ where: { status: 'PENDING' } }),
    ]);
    return { customers, masters, pendingMasters };
  }

  @Get('masters')
  async listMasters(@Query('status') status: unknown): Promise<{ masters: AdminMasterView[] }> {
    return { masters: await this.masters.list(parseMasterStatus(status)) };
  }

  @Post('masters/:userId/approve')
  @HttpCode(200)
  async approve(@Param('userId') userId: string): Promise<{ master: AdminMasterView }> {
    return { master: await this.masters.decide(parseId(userId), 'APPROVED') };
  }

  @Post('masters/:userId/reject')
  @HttpCode(200)
  async reject(@Param('userId') userId: string): Promise<{ master: AdminMasterView }> {
    return { master: await this.masters.decide(parseId(userId), 'REJECTED') };
  }

  @Get('masters/:userId/documents/:documentId')
  @Header('Cache-Control', 'private, max-age=3600')
  @Header('X-Content-Type-Options', 'nosniff')
  async document(
    @Param('userId') userId: string,
    @Param('documentId') documentId: string,
  ): Promise<StreamableFile> {
    const { mime, data } = await this.documents.read(parseId(userId), parseId(documentId));
    return new StreamableFile(data, { type: mime });
  }
}
