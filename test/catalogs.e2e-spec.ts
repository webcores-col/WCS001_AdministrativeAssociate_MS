import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { loginAsAdmin } from './lib/auth-helper';
import { bootstrapTestApp } from './lib/bootstrap-app';

describe('Catalogs (e2e)', () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    app = await bootstrapTestApp();
    token = await loginAsAdmin(app);
  });

  afterAll(async () => {
    await app.close();
  });

  const auth = () => ({ Authorization: `Bearer ${token}` });

  it('lists seeded catalogs with the legacy dataset shape', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/catalogs/types-identities/list')
      .set(auth());
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('SUCCESS');
    expect(Array.isArray(res.body.dataset)).toBe(true);
    expect(res.body.dataset.some((row: any) => row.code === 'C')).toBe(true);
  });

  it('creates a catalog entry and rejects a duplicate code', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/catalogs/civil-status/add')
      .set(auth())
      .send({ code: 'E2E', label: 'Estado E2E' });
    expect(created.status).toBe(201);

    const duplicate = await request(app.getHttpServer())
      .post('/api/v1/catalogs/civil-status/add')
      .set(auth())
      .send({ code: 'E2E', label: 'Otro' });
    expect(duplicate.status).toBe(409);
  });

  it('deletes a catalog entry', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/catalogs/headquarters/add')
      .set(auth())
      .send({ code: '99', label: 'Sede Temporal' });

    const removed = await request(app.getHttpServer())
      .delete('/api/v1/catalogs/headquarters/remove/99')
      .set(auth());
    expect(removed.status).toBe(200);

    const missing = await request(app.getHttpServer())
      .delete('/api/v1/catalogs/headquarters/remove/99')
      .set(auth());
    expect(missing.status).toBe(404);
  });

  it('rejects catalog reads without authentication', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/catalogs/types-identities/list');
    expect(res.status).toBe(401);
  });
});
