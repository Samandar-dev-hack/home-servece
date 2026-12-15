import { PrismaClient } from '@prisma/client';

export async function resetDb(prisma: PrismaClient): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "PhoneCode", "MasterProfile", "User" RESTART IDENTITY CASCADE');
}

export async function ageCodes(prisma: PrismaClient, seconds: number): Promise<void> {
  if (!Number.isInteger(seconds)) throw new Error('seconds must be an integer');
  await prisma.$executeRawUnsafe(
    `UPDATE "PhoneCode" SET "createdAt" = "createdAt" - interval '${seconds} seconds', "expiresAt" = "expiresAt" - interval '${seconds} seconds'`,
  );
}
