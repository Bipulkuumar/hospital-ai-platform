import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const backendRoot = path.resolve(import.meta.dirname, '..');
const require = createRequire(path.join(backendRoot, 'package.json'));
const dotenv = require('dotenv');

const EXPECTED_TEST_DATABASE = 'hospital_ai_test';
const envTestPath = path.join(backendRoot, '.env.test.local');

if (!fs.existsSync(envTestPath)) {
  console.error(
    `Missing ${envTestPath}. Create it with DATABASE_URL pointing to "${EXPECTED_TEST_DATABASE}" before migrating.`,
  );
  process.exit(1);
}

const result = dotenv.config({
  path: envTestPath,
  override: true,
});

if (result.error) {
  console.error(
    `Failed to load ${envTestPath}: ${result.error.message}`,
  );
  process.exit(1);
}

const rawUrl = process.env.DATABASE_URL;
if (!rawUrl || rawUrl.trim().length === 0) {
  console.error(
    `DATABASE_URL is missing from ${envTestPath}; refusing to run Prisma.`,
  );
  process.exit(1);
}

let dbName = '';
try {
  const parsed = new URL(rawUrl);
  dbName = parsed.pathname.replace(/^\/+|\/+$/g, '');
} catch {
  console.error('DATABASE_URL in .env.test.local is invalid; refusing to run.');
  process.exit(1);
}

if (dbName !== EXPECTED_TEST_DATABASE) {
  console.error(
    `Unsafe DATABASE_URL target "${dbName || '<empty>'}": test migrations may only target "${EXPECTED_TEST_DATABASE}".`,
  );
  process.exit(1);
}

const isStatusCheck = process.argv.includes('--status');
const prismaArgs = isStatusCheck
  ? ['prisma', 'migrate', 'status']
  : ['prisma', 'migrate', 'deploy'];

const child = spawnSync('npx', prismaArgs, {
  cwd: backendRoot,
  env: {
    ...process.env,
    DATABASE_URL: rawUrl,
  },
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

if (child.error) {
  console.error(`Failed to execute Prisma CLI: ${child.error.message}`);
  process.exit(1);
}

process.exit(child.status ?? 1);
