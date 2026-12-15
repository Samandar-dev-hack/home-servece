import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const pgBin = process.env.PG_BIN ?? 'D:\\postgersql\\bin';
const pgData = process.env.PG_DATA ?? 'D:\\home-service-db\\data';
const pgPort = process.env.PG_PORT ?? '5433';
const pgLog = join(pgData, '..', 'postgres.log');
const exe = (name) => join(pgBin, process.platform === 'win32' ? `${name}.exe` : name);

const run = (name, args) => spawnSync(exe(name), args, { stdio: 'inherit' });
const isReady = () =>
  spawnSync(exe('pg_isready'), ['-h', 'localhost', '-p', pgPort], { stdio: 'ignore' }).status === 0;

const command = process.argv[2];

if (command === 'status') {
  const up = isReady();
  console.log(up ? 'ishlayapti' : "to'xtagan");
  process.exit(up ? 0 : 1);
} else if (command === 'start') {
  if (isReady()) {
    console.log('ishlayapti');
    process.exit(0);
  }
  const result = run('pg_ctl', ['-D', pgData, '-l', pgLog, '-w', 'start']);
  process.exit(result.status ?? 1);
} else if (command === 'stop') {
  const result = run('pg_ctl', ['-D', pgData, '-m', 'fast', 'stop']);
  process.exit(result.status ?? 1);
} else {
  console.error('Ishlatilishi: node scripts/db.mjs start | stop | status');
  process.exit(2);
}
