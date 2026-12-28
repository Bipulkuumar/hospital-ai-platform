import path from 'node:path';

import { loadAndVerifyTestDatabaseEnv } from './helpers/test-db-guard.js';

const backendRoot = path.resolve(import.meta.dirname, '..');

// Runs before setup-e2e.ts imports NestJS/Prisma modules so DATABASE_URL is
// always overridden from .env.test.local and verified before any module loads.
loadAndVerifyTestDatabaseEnv(backendRoot);

(globalThis as { __HOSPITAL_AI_E2E_ENV_LOADED__?: boolean }).__HOSPITAL_AI_E2E_ENV_LOADED__ =
  true;
