import { Injectable, NotFoundException } from '@nestjs/common';
import { MasterStatus } from '@prisma/client';
import { httpError } from '../common/http-errors';
import { ACTIVE_STATUSES } from '../master/master-access';
import { ADMIN_MASTER_INCLUDE, AdminMasterView, toAdminMaster } from '../master/master.view';
import { PrismaService } from '../prisma/prisma.service';

const STATUSES: readonly MasterStatus[] = ['PENDING', 'APPROVED', 'REJECTED'];

export function parseMasterStatus(value: unknown): MasterStatus {
  if (value === undefined) return 'PENDING';
  if (typeof value !== 'string' || !(STATUSES as readonly string[]).includes(value))
    throw httpError('BAD_REQUEST');
  return value as MasterStatus;
}

@Injectable()
export class AdminMastersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(status: MasterStatus): Promise<AdminMasterView[]> {
    const profiles = await this.prisma.masterProfile.findMany({
      where: { status, user: { role: 'MASTER' } },
      orderBy: [{ appliedAt: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
      include: ADMIN_MASTER_INCLUDE,
    });
    return profiles.map(toAdminMaster);
  }

  async decide(userId: number, status: MasterStatus): Promise<AdminMasterView> {
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.masterProfile.updateMany({
        where: { userId, user: { role: 'MASTER' } },
        data: { status },
      });
      if (count === 0) throw new NotFoundException();
      if (status === 'APPROVED') return;
      const active = await tx.order.findMany({
        where: { masterId: userId, status: { in: [...ACTIVE_STATUSES] } },
        select: { id: true },
      });
      if (active.length === 0) return;
      const ids = active.map((order) => order.id);
      await tx.order.updateMany({
        where: { id: { in: ids } },
        data: { status: 'NEW', masterId: null, etaMinutes: null, etaSetAt: null },
      });
      await tx.orderEvent.createMany({
        data: ids.map((orderId) => ({
          orderId,
          status: 'NEW' as const,
          actorId: null,
          note: 'master-rejected',
        })),
      });
    });
    const profile = await this.prisma.masterProfile.findUniqueOrThrow({
      where: { userId },
      include: ADMIN_MASTER_INCLUDE,
    });
    return toAdminMaster(profile);
  }
}
