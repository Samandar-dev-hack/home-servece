export type Role = 'CUSTOMER' | 'MASTER' | 'ADMIN';

export type MasterStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type SessionUser = {
  id: number;
  email: string;
  phone: string;
  fullName: string;
  role: Role;
  masterStatus: MasterStatus | null;
};
