import { Body, Controller, Delete, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SessionUser } from '../auth/session-user';
import { parseId } from '../common/parse';
import { parseAddress } from './address.dto';
import { AddressesService, AddressView } from './addresses.service';

@Controller('addresses')
@UseGuards(AuthGuard, RolesGuard)
@Roles('CUSTOMER')
export class AddressesController {
  constructor(private readonly addresses: AddressesService) {}

  @Get()
  async list(@CurrentUser() user: SessionUser): Promise<{ addresses: AddressView[] }> {
    return { addresses: await this.addresses.list(user.id) };
  }

  @Post()
  async create(@CurrentUser() user: SessionUser, @Body() body: unknown): Promise<{ address: AddressView }> {
    return { address: await this.addresses.create(user.id, parseAddress(body)) };
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentUser() user: SessionUser, @Param('id') id: string): Promise<void> {
    await this.addresses.remove(user.id, parseId(id));
  }
}
