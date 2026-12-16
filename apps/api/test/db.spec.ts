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

  it('rejects a second user with the same email', async () => {
    await prisma.user.create({ data: { email: 'ali@example.com', phone: '+998901234567', passwordHash: 'x', fullName: 'A', role: 'CUSTOMER' } });
    await expect(
      prisma.user.create({ data: { email: 'ali@example.com', phone: '+998907654321', passwordHash: 'y', fullName: 'B', role: 'MASTER' } }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  it('allows two users with the same phone', async () => {
    await prisma.user.create({ data: { email: 'ali@example.com', phone: '+998901234567', passwordHash: 'x', fullName: 'A', role: 'CUSTOMER' } });
    await prisma.user.create({ data: { email: 'vali@example.com', phone: '+998901234567', passwordHash: 'y', fullName: 'B', role: 'MASTER' } });
    expect(await prisma.user.count({ where: { phone: '+998901234567' } })).toBe(2);
  });

  it('starts a master profile as PENDING and deletes it with the user', async () => {
    const u = await prisma.user.create({
      data: { email: 'usta@example.com', phone: '+998901112233', passwordHash: 'x', fullName: 'Usta', role: 'MASTER', masterProfile: { create: {} } },
      include: { masterProfile: true },
    });
    expect(u.masterProfile?.status).toBe('PENDING');
    await prisma.user.delete({ where: { id: u.id } });
    expect(await prisma.masterProfile.count()).toBe(0);
  });
});
