import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { afterAll } from 'vitest';

import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { assertSafeTestDatabaseUrl } from './helpers/test-db-guard.js';

const activeApps = new Set<INestApplication>();

export async function createE2eTestApp(): Promise<INestApplication> {
  assertSafeTestDatabaseUrl(process.env.DATABASE_URL);

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.init();
  activeApps.add(app);
  return app;
}

export async function closeE2eTestApp(
  app: INestApplication | undefined,
): Promise<void> {
  if (!app) {
    return;
  }

  activeApps.delete(app);
  const prisma = app.get(PrismaService, { strict: false });
  let closedCleanly = false;

  try {
    await app.close();
    closedCleanly = true;
  } finally {
    // app.close() calls PrismaService.onModuleDestroy(); only force $disconnect()
    // if app.close() failed before completing Nest lifecycle teardown.
    if (!closedCleanly && prisma) {
      await prisma.$disconnect();
    }
  }
}

afterAll(async () => {
  let firstError: unknown;

  for (const app of Array.from(activeApps)) {
    try {
      await closeE2eTestApp(app);
    } catch (error) {
      firstError ??= error;
    }
  }

  if (firstError !== undefined) {
    throw firstError;
  }
});
