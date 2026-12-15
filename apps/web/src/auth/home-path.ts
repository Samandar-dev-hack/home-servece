import type { Role } from './types';

export function homePathFor(role: Role): '/mijoz' | '/usta' | '/admin' {
  switch (role) {
    case 'CUSTOMER':
      return '/mijoz';
    case 'MASTER':
      return '/usta';
    case 'ADMIN':
      return '/admin';
  }
}
