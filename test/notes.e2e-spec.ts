import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { loginAsAdmin } from './lib/auth-helper';
import { bootstrapTestApp } from './lib/bootstrap-app';

describe('Notes (e2e)', () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    app = await bootstrapTestApp();
    token = await loginAsAdmin(app);

    await request(app.getHttpServer())
      .post('/api/v1/associates/add')
      .set({ Authorization: `Bearer ${token}` })
      .send({ numberIdentity: 'NOTE-001', typeIdentity: 'C', names: 'Titular', surname1: 'Notes' });

    await request(app.getHttpServer())
      .post('/api/v1/catalogs/types-notes/add')
      .set({ Authorization: `Bearer ${token}` })
      .send({ code: 'E2E-PAG', label: 'Pagaré de prueba' });
  });

  afterAll(async () => {
    await app.close();
  });

  const auth = () => ({ Authorization: `Bearer ${token}` });

  it('creates a note and rejects an exact duplicate', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/notes/add')
      .set(auth())
      .send({ numberIdentity: 'NOTE-001', typeNote: 'E2E-PAG' });
    expect(created.status).toBe(201);

    const duplicate = await request(app.getHttpServer())
      .post('/api/v1/notes/add')
      .set(auth())
      .send({ numberIdentity: 'NOTE-001', typeNote: 'E2E-PAG' });
    expect(duplicate.status).toBe(409);
  });

  it('lists notes for an associate', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/notes/list/NOTE-001').set(auth());
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.dataset)).toBe(true);
    expect(res.body.dataset.length).toBeGreaterThan(0);
  });
});
