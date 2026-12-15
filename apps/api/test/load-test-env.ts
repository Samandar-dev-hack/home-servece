import { join } from 'node:path';

export function loadTestEnv(): void {
  process.loadEnvFile(join(__dirname, '..', '.env.test'));
  if (!process.env.DATABASE_URL?.includes('schema=test')) {
    throw new Error('DATABASE_URL test sxemasiga qaramaydi: testlar to\'xtatildi');
  }
}
