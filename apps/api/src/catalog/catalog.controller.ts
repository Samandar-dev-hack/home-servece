import { Controller, Get } from '@nestjs/common';
import { PriceKind, ServiceCategory } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type CatalogService = { key: string; category: ServiceCategory; priceKind: PriceKind; amount: number | null };
export type DistrictView = { id: number; slug: string };

@Controller()
export class CatalogController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('catalog')
  async catalog(): Promise<{ services: CatalogService[] }> {
    const services = await this.prisma.service.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      select: { key: true, category: true, priceKind: true, amount: true },
    });
    return { services };
  }

  @Get('districts')
  async districts(): Promise<{ districts: DistrictView[] }> {
    const districts = await this.prisma.district.findMany({
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      select: { id: true, slug: true },
    });
    return { districts };
  }
}
