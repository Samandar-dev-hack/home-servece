import { PrismaClient } from '@prisma/client';
import { join } from 'node:path';
import { ensureAdmin } from '../src/admin/ensure-admin';

async function main(): Promise<void> {
  process.loadEnvFile(join(process.cwd(), '.env'));
  const { ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PHONE || !ADMIN_PASSWORD || !ADMIN_NAME) {
    throw new Error("ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD va ADMIN_NAME apps/api/.env faylida to'ldirilishi shart");
  }
  const prisma = new PrismaClient();
  try {
    const result = await ensureAdmin(prisma, {
      email: ADMIN_EMAIL,
      phone: ADMIN_PHONE,
      password: ADMIN_PASSWORD,
      fullName: ADMIN_NAME,
    });
    console.log(result === 'created' ? 'Admin yaratildi' : 'Admin allaqachon bor');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Noma'lum xato");
  process.exit(1);
});
