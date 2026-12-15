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
