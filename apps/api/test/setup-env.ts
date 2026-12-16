import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadTestEnv } from './load-test-env';

loadTestEnv();
process.env.UPLOAD_DIR = join(tmpdir(), 'home-service-api-test-uploads');
