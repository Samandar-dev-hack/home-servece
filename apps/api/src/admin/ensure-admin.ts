import { HttpException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { parseRegister } from '../auth/auth.dto';

export type AdminInput = { email: string; phone: string; password: string; fullName: string };

function validate(input: AdminInput) {
  try {
    return parseRegister({ ...input, role: 'CUSTOMER' });
  } catch (error) {
    if (error instanceof HttpException) {
      const body = error.getResponse() as { message: string };
      throw new Error(body.message);
    }
    throw error;
  }
}

export async function ensureAdmin(prisma: PrismaClient, input: AdminInput): Promise<'created' | 'exists'> {
  const valid = validate(input);
  const found = await prisma.user.findUnique({ where: { email: valid.email } });
  if (found) {
    if (found.role === 'ADMIN') return 'exists';
    throw new Error('Bu email boshqa hisobga tegishli');
  }
  const cost = Number.parseInt(process.env.BCRYPT_COST ?? '12', 10);
  const passwordHash = await bcrypt.hash(valid.password, cost);
  await prisma.user.create({
    data: { email: valid.email, phone: valid.phone, passwordHash, fullName: valid.fullName, role: 'ADMIN' },
  });
  return 'created';
}
