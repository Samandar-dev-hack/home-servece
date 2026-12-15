import { join } from 'node:path';

function hasTestSchema(url: string | undefined): boolean {
  if (!url) return false;
  try {
    return new URL(url).searchParams.get('schema') === 'test';
  } catch {
    return false;
  }
}

export function loadTestEnv(): void {
  process.loadEnvFile(join(__dirname, '..', '.env.test'));
  if (!hasTestSchema(process.env.DATABASE_URL)) {
    throw new Error('DATABASE_URL test sxemasiga qaramaydi: testlar to\'xtatildi');
  }
}
