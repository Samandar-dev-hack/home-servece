import { PrismaClient } from '@prisma/client';

export async function resetDb(prisma: PrismaClient): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "OrderPhoto", "OrderEvent", "Order", "Address", "MasterProfile", "User" RESTART IDENTITY CASCADE',
  );
}
