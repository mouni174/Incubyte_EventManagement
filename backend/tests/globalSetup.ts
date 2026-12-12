import { execFileSync } from 'node:child_process';
import path from 'node:path';

const TEST_DATABASE_URLS = [
  'file:./test.db',
  'file:./auth-test.db',
  'file:./events-test.db',
  'file:./bookings-test.db',
];

export default async function globalSetup(): Promise<void> {
  const backendRoot = path.resolve(__dirname, '..');
  const prismaCli = require.resolve('prisma/build/index.js');

  for (const databaseUrl of TEST_DATABASE_URLS) {
    execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy'], {
      cwd: backendRoot,
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
      },
      stdio: 'pipe',
    });
  }
}
