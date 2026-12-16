import { MasterProfile, MasterStatus, Role, User } from '@prisma/client';

export type SessionUser = {
  id: number;
  email: string;
  phone: string;
  fullName: string;
  role: Role;
  masterStatus: MasterStatus | null;
};

export function toSessionUser(user: User & { masterProfile: MasterProfile | null }): SessionUser {
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    fullName: user.fullName,
    role: user.role,
    masterStatus: user.masterProfile?.status ?? null,
  };
}

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}
