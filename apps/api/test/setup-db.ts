import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { loadTestEnv } from './load-test-env';

export default function setup(): void {
  loadTestEnv();
  execSync('pnpm exec prisma migrate deploy', {
    cwd: join(__dirname, '..'),
    env: process.env,
    stdio: 'pipe',
  });
}
