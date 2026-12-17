import { Injectable } from '@nestjs/common';
import { PriceKind, ServiceCategory } from '@prisma/client';
import { orderError } from '../orders/order.errors';
import { PrismaService } from '../prisma/prisma.service';
import { PriceInput } from './admin.dto';

export type AdminService = {
  key: string;
  category: ServiceCategory;
  priceKind: PriceKind;
  amount: number | null;
  active: boolean;
  sortOrder: number;
};

const SERVICE_SELECT = {
  key: true,
  category: true,
  priceKind: true,
  amount: true,
  active: true,
  sortOrder: true,
} as const;

@Injectable()
export class AdminServicesService {
  constructor(private readonly prisma: PrismaService) {}

  list(): Promise<AdminService[]> {
    return this.prisma.service.findMany({
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      select: SERVICE_SELECT,
    });
  }

  async update(key: string, input: PriceInput): Promise<AdminService> {
    const { count } = await this.prisma.service.updateMany({ where: { key }, data: input });
    if (count === 0) throw orderError('SERVICE_INVALID');
    return this.prisma.service.findUniqueOrThrow({ where: { key }, select: SERVICE_SELECT });
  }
}
