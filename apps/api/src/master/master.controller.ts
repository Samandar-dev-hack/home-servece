import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SessionUser } from '../auth/session-user';
import { parseId } from '../common/parse';
import { MasterDocumentsService } from './master-documents.service';
import { MasterOrdersService } from './master-orders.service';
import { MasterProfileService } from './master-profile.service';
import { parseLocation, parseProfile } from './master.dto';
import { AvailableOrder, MasterOrder, MasterOrderSummary, MasterProfileView } from './master.view';

@Controller('master')
@UseGuards(AuthGuard, RolesGuard)
@Roles('MASTER')
export class MasterController {
  constructor(
    private readonly profiles: MasterProfileService,
    private readonly documents: MasterDocumentsService,
    private readonly orders: MasterOrdersService,
  ) {}

  @Get('profile')
  async profile(@CurrentUser() user: SessionUser): Promise<{ profile: MasterProfileView }> {
    return { profile: await this.profiles.get(user.id) };
  }

  @Put('profile')
  async updateProfile(
    @CurrentUser() user: SessionUser,
    @Body() body: unknown,
  ): Promise<{ profile: MasterProfileView }> {
    return { profile: await this.profiles.update(user.id, parseProfile(body)) };
  }

  @Post('documents')
  async addDocument(
    @CurrentUser() user: SessionUser,
    @Req() req: Request,
  ): Promise<{ document: { id: number } }> {
    return { document: await this.documents.add(user.id, req.body) };
  }

  @Delete('documents/:id')
  @HttpCode(204)
  async removeDocument(@CurrentUser() user: SessionUser, @Param('id') id: string): Promise<void> {
    await this.documents.remove(user.id, parseId(id));
  }

  @Get('orders/available')
  async available(
    @CurrentUser() user: SessionUser,
    @Query('lat') lat: unknown,
    @Query('lon') lon: unknown,
  ): Promise<{ orders: AvailableOrder[] }> {
    return { orders: await this.orders.available(user.id, parseLocation(lat, lon)) };
  }

  @Get('orders')
  async list(@CurrentUser() user: SessionUser): Promise<{ orders: MasterOrderSummary[] }> {
    return { orders: await this.orders.list(user.id) };
  }

  @Get('orders/:id')
  async detail(@CurrentUser() user: SessionUser, @Param('id') id: string): Promise<{ order: MasterOrder }> {
    return { order: await this.orders.detail(user.id, parseId(id)) };
  }

  @Post('orders/:id/take')
  @HttpCode(200)
  async take(@CurrentUser() user: SessionUser, @Param('id') id: string): Promise<{ order: MasterOrder }> {
    return { order: await this.orders.take(user.id, parseId(id)) };
  }

  @Post('orders/:id/accept')
  @HttpCode(200)
  async accept(@CurrentUser() user: SessionUser, @Param('id') id: string): Promise<{ order: MasterOrder }> {
    return { order: await this.orders.accept(user.id, parseId(id)) };
  }

  @Post('orders/:id/decline')
  @HttpCode(204)
  async decline(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<void> {
    await this.orders.decline(user.id, parseId(id), body);
  }

  @Post('orders/:id/on-the-way')
  @HttpCode(200)
  async onTheWay(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<{ order: MasterOrder }> {
    return { order: await this.orders.onTheWay(user.id, parseId(id), body) };
  }

  @Post('orders/:id/start')
  @HttpCode(200)
  async start(@CurrentUser() user: SessionUser, @Param('id') id: string): Promise<{ order: MasterOrder }> {
    return { order: await this.orders.start(user.id, parseId(id)) };
  }

  @Post('orders/:id/finish')
  @HttpCode(200)
  async finish(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<{ order: MasterOrder }> {
    return { order: await this.orders.finish(user.id, parseId(id), body) };
  }

  @Post('orders/:id/release')
  @HttpCode(204)
  async release(
    @CurrentUser() user: SessionUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ): Promise<void> {
    await this.orders.release(user.id, parseId(id), body);
  }
}
