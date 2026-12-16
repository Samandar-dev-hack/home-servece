import { PrismaClient } from '@prisma/client';
import { resetDb } from './helpers/db';

describe('database', () => {
  const prisma = new PrismaClient();

  beforeEach(async () => {
    await resetDb(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('rejects a second user with the same phone', async () => {
    await prisma.user.create({ data: { phone: '+998901234567', passwordHash: 'x', fullName: 'A', role: 'CUSTOMER' } });
    await expect(
      prisma.user.create({ data: { phone: '+998901234567', passwordHash: 'y', fullName: 'B', role: 'MASTER' } }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('has no email column and no code table any more', async () => {
    const columns = await prisma.$queryRaw<{ column_name: string }[]>`
      SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'User'`;
    expect(columns.map((c) => c.column_name).sort()).toEqual(
      ['createdAt', 'fullName', 'id', 'passwordHash', 'phone', 'role', 'sessionVersion'].sort(),
    );
    const tables = await prisma.$queryRaw<{ table_name: string }[]>`
      SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() AND table_name <> '_prisma_migrations'`;
    expect(tables.map((t) => t.table_name).sort()).toEqual(['MasterProfile', 'User']);
    const types = await prisma.$queryRaw<{ typname: string }[]>`
      SELECT t.typname FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
      WHERE n.nspname = current_schema() AND t.typtype = 'e'`;
    expect(types.map((t) => t.typname).sort()).toEqual(['MasterStatus', 'Role']);
  });

  it('starts a master profile as PENDING and deletes it with the user', async () => {
    const u = await prisma.user.create({
      data: { phone: '+998901112233', passwordHash: 'x', fullName: 'Usta', role: 'MASTER', masterProfile: { create: {} } },
      include: { masterProfile: true },
    });
    expect(u.masterProfile?.status).toBe('PENDING');
    await prisma.user.delete({ where: { id: u.id } });
    expect(await prisma.masterProfile.count()).toBe(0);
  });
});
