import { describe, expect, it } from 'vitest';

import {
  assertSafeTestDatabaseUrl,
  EXPECTED_TEST_DATABASE,
  extractDatabaseName,
} from './test-db-guard.js';

describe('test-db-guard', () => {
  it('accepts connection strings targeting hospital_ai_test including trailing slashes', () => {
    expect(
      assertSafeTestDatabaseUrl(
        `postgresql://user:secret@localhost:5432/${EXPECTED_TEST_DATABASE}?schema=public`,
      ),
    ).toBe(EXPECTED_TEST_DATABASE);

    expect(
      assertSafeTestDatabaseUrl(
        `postgresql://user:secret@localhost:5432/${EXPECTED_TEST_DATABASE}/?schema=public`,
      ),
    ).toBe(EXPECTED_TEST_DATABASE);

    expect(
      extractDatabaseName(
        `postgresql://user:secret@localhost:5432/${EXPECTED_TEST_DATABASE}///`,
      ),
    ).toBe(EXPECTED_TEST_DATABASE);
  });

  it('rejects connection strings targeting hospital_ai or any non-test database without exposing credentials', () => {
    const devUrl =
      'postgresql://secret_user:secret_pass@localhost:5432/hospital_ai?schema=public';

    let caughtError: Error | undefined;
    try {
      assertSafeTestDatabaseUrl(devUrl);
    } catch (error) {
      caughtError = error as Error;
    }

    expect(caughtError).toBeInstanceOf(Error);
    expect(caughtError?.message).toContain('hospital_ai');
    expect(caughtError?.message).not.toContain('secret_user');
    expect(caughtError?.message).not.toContain('secret_pass');

    expect(() =>
      assertSafeTestDatabaseUrl(
        'postgresql://user:pass@localhost:5432/hospital_ai/',
      ),
    ).toThrow(/Unsafe DATABASE_URL target/);
    expect(() =>
      assertSafeTestDatabaseUrl(
        'postgresql://user:pass@localhost:5432/hospital_ai_test/extra',
      ),
    ).toThrow(/Unsafe DATABASE_URL target/);
    expect(() =>
      assertSafeTestDatabaseUrl(
        'postgresql://user:pass@localhost:5432/postgres',
      ),
    ).toThrow(/Unsafe DATABASE_URL target/);
    expect(() => assertSafeTestDatabaseUrl(undefined)).toThrow(
      /DATABASE_URL is missing/,
    );
    expect(() => assertSafeTestDatabaseUrl('not-a-url')).toThrow(
      /not a valid database URL/,
    );
  });

  it('ordinary npm test does not run E2E env setup regardless of shell DATABASE_URL', () => {
    expect(
      (globalThis as { __HOSPITAL_AI_E2E_ENV_LOADED__?: boolean })
        .__HOSPITAL_AI_E2E_ENV_LOADED__,
    ).toBeUndefined();
  });
});
