import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { bootstrapTestApp } from './lib/bootstrap-app';
import { E2E_ADMIN_PASSWORD, E2E_ADMIN_USERNAME } from './global-setup';

describe('Auth (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await bootstrapTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects login with an invalid password', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: E2E_ADMIN_USERNAME, password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body.status).toBe('WARNING');
  });

  it('logs in and returns an access + refresh token pair', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: E2E_ADMIN_USERNAME, password: E2E_ADMIN_PASSWORD });

    expect(res.status).toBe(201);
    expect(res.body.dataset.accessToken).toBeDefined();
    expect(res.body.dataset.refreshToken).toBeDefined();
    expect(res.body.dataset.user.password).toBeUndefined();
  });

  it('rejects protected routes without a token', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/users/data');
    expect(res.status).toBe(401);
  });

  it('rotates the refresh token and rejects reuse of the old one', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: E2E_ADMIN_USERNAME, password: E2E_ADMIN_PASSWORD });
    const originalRefresh = login.body.dataset.refreshToken;

    const rotated = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: originalRefresh });
    expect(rotated.status).toBe(201);
    expect(rotated.body.dataset.refreshToken).not.toBe(originalRefresh);

    const reused = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: originalRefresh });
    expect(reused.status).toBe(401);
  });

  it('accepts a valid access token on a protected route', async () => {
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username: E2E_ADMIN_USERNAME, password: E2E_ADMIN_PASSWORD });

    const res = await request(app.getHttpServer())
      .get('/api/v1/users/data')
      .set('Authorization', `Bearer ${login.body.dataset.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.dataset.username).toBe(E2E_ADMIN_USERNAME);
  });
});
