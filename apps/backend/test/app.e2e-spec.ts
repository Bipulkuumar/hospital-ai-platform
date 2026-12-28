import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { afterEach, beforeEach, describe, it } from 'vitest';

import { closeE2eTestApp, createE2eTestApp } from './setup-e2e.js';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    app = await createE2eTestApp();
  });

  afterEach(async () => {
    await closeE2eTestApp(app);
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer() as App)
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });
});
