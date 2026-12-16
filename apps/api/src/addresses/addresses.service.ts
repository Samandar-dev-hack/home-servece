import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { orderError } from '../orders/order.errors';
import { PrismaService } from '../prisma/prisma.service';
import { AddressInput } from './address.dto';

export const MAX_ADDRESSES = 10;

export type AddressView = {
  id: number;
  districtId: number;
  street: string;
  house: string;
  apartment: string | null;
  landmark: string | null;
  latitude: number | null;
  longitude: number | null;
};

const ADDRESS_SELECT = {
  id: true,
  districtId: true,
  street: true,
  house: true,
  apartment: true,
  landmark: true,
  latitude: true,
  longitude: true,
} as const;

@Injectable()
export class AddressesService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: number): Promise<AddressView[]> {
    return this.prisma.address.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: ADDRESS_SELECT,
    });
  }

  async create(userId: number, input: AddressInput): Promise<AddressView> {
    await this.assertDistrict(input.districtId);
    return this.prisma.$transaction((tx) => this.createIn(tx, userId, input));
  }

  async assertDistrict(districtId: number): Promise<void> {
    const found = await this.prisma.district.findUnique({ where: { id: districtId }, select: { id: true } });
    if (!found) throw orderError('DISTRICT_INVALID');
  }

  async createIn(tx: Prisma.TransactionClient, userId: number, input: AddressInput): Promise<AddressView> {
    if (!(await this.hasRoom(tx, userId))) throw orderError('ADDRESS_LIMIT');
    return tx.address.create({ data: { userId, ...input }, select: ADDRESS_SELECT });
  }

  async saveIfRoom(tx: Prisma.TransactionClient, userId: number, input: AddressInput): Promise<void> {
    if (await this.hasRoom(tx, userId)) await tx.address.create({ data: { userId, ...input } });
  }

  private async hasRoom(tx: Prisma.TransactionClient, userId: number): Promise<boolean> {
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR NO KEY UPDATE`;
    return (await tx.address.count({ where: { userId } })) < MAX_ADDRESSES;
  }

  async remove(userId: number, id: number): Promise<void> {
    const { count } = await this.prisma.address.deleteMany({ where: { id, userId } });
    if (count === 0) throw new NotFoundException();
  }
}
