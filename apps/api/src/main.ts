import { existsSync } from 'node:fs';
import { join } from 'node:path';

function loadEnvFile(): void {
  const candidates = [join(__dirname, '..', '.env'), join(__dirname, '..', '..', '.env')];
  const found = candidates.find((path) => existsSync(path));
  if (found) process.loadEnvFile(found);
}

loadEnvFile();

async function bootstrap() {
  const { createApp } = await import('./app.factory');
  const app = await createApp();
  await app.listen(process.env.PORT ?? 4020);
}

bootstrap();
