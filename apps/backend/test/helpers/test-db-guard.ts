import path from 'node:path';
import dotenv from 'dotenv';

export const EXPECTED_TEST_DATABASE = 'hospital_ai_test';

export function extractDatabaseName(connectionString: string): string {
  const parsed = new URL(connectionString);
  return parsed.pathname.replace(/^\/+|\/+$/g, '');
}

export function assertSafeTestDatabaseUrl(
  connectionString: string | undefined,
): string {
  if (!connectionString || connectionString.trim().length === 0) {
    throw new Error(
      `DATABASE_URL is missing; E2E tests and test migrations require "${EXPECTED_TEST_DATABASE}".`,
    );
  }

  let dbName: string;
  try {
    dbName = extractDatabaseName(connectionString);
  } catch {
    throw new Error(
      'DATABASE_URL is not a valid database URL; refusing to connect.',
    );
  }

  if (dbName !== EXPECTED_TEST_DATABASE) {
    throw new Error(
      `Unsafe DATABASE_URL target "${dbName || '<empty>'}": refusing to run against any database other than "${EXPECTED_TEST_DATABASE}".`,
    );
  }

  return dbName;
}

export function loadAndVerifyTestDatabaseEnv(
  backendRoot: string = process.cwd(),
): string {
  const envTestPath = path.join(backendRoot, '.env.test.local');
  const result = dotenv.config({
    path: envTestPath,
    override: true,
  });

  if (result.error) {
    throw new Error(
      `Failed to load test environment file at ${envTestPath}: ${result.error.message}`,
    );
  }

  return assertSafeTestDatabaseUrl(process.env.DATABASE_URL);
}
