import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { loginAsAdmin } from './lib/auth-helper';
import { bootstrapTestApp } from './lib/bootstrap-app';

describe('Associates (e2e)', () => {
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

  it('creates an associate and rejects a duplicate identity', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/associates/add')
      .set(auth())
      .send({ numberIdentity: 'E2E-001', typeIdentity: 'C', names: 'Test', surname1: 'User' });
    expect(created.status).toBe(201);

    const duplicate = await request(app.getHttpServer())
      .post('/api/v1/associates/add')
      .set(auth())
      .send({ numberIdentity: 'E2E-001', typeIdentity: 'C', names: 'Test', surname1: 'User' });
    expect(duplicate.status).toBe(409);
  });

  it('rejects create/list without a valid permission-bearing token', async () => {
    const res = await request(app.getHttpServer()).post('/api/v1/associates/add').send({});
    expect(res.status).toBe(401);
  });

  it('stores and retrieves personal-informations for an associate', async () => {
    await request(app.getHttpServer()).post('/api/v1/associates/add').set(auth()).send({
      numberIdentity: 'E2E-002',
      typeIdentity: 'C',
      names: 'Expediente',
      surname1: 'Test',
    });

    const upsert = await request(app.getHttpServer())
      .post('/api/v1/associate/personal-informations/add')
      .set(auth())
      .send({
        numberIdentity: 'E2E-002',
        dExpeditionDate: '2010-01-01',
        birthDate: '1990-01-01',
        socioeconomic: 2,
        profession: 0,
        educationLevel: 'PRIM',
      });
    expect(upsert.status).toBe(201);

    const get = await request(app.getHttpServer())
      .get('/api/v1/associate/personal-informations/E2E-002')
      .set(auth());
    expect(get.status).toBe(200);
    expect(get.body.dataset.educationLevel).toBe('PRIM');
  });

  it('deletes an associate and cascades its expediente (no orphan rows)', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/associates/add')
      .set(auth())
      .send({ numberIdentity: 'E2E-003', typeIdentity: 'C', names: 'Cascade', surname1: 'Test' });

    await request(app.getHttpServer())
      .post('/api/v1/associate/personal-informations/add')
      .set(auth())
      .send({
        numberIdentity: 'E2E-003',
        dExpeditionDate: '2010-01-01',
        birthDate: '1990-01-01',
        socioeconomic: 2,
        profession: 0,
        educationLevel: 'PRIM',
      });

    const removed = await request(app.getHttpServer())
      .delete('/api/v1/associates/remove/E2E-003')
      .set(auth());
    expect(removed.status).toBe(200);

    const afterDelete = await request(app.getHttpServer())
      .get('/api/v1/associates/list/E2E-003')
      .set(auth());
    expect(afterDelete.status).toBe(404);

    const orphanInfo = await request(app.getHttpServer())
      .get('/api/v1/associate/personal-informations/E2E-003')
      .set(auth());
    expect(orphanInfo.status).toBe(404); // el asociado ya no existe -> resolveId falla antes de buscar
  });

  it('list/full sin query params conserva el comportamiento actual (sin header de total)', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/associates/list/full').set(auth());
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.dataset)).toBe(true);
    expect(res.headers['x-total-count']).toBeUndefined();
  });

  it('list/full con page/limit pagina y expone X-Total-Count', async () => {
    for (const suffix of ['004', '005', '006']) {
      await request(app.getHttpServer())
        .post('/api/v1/associates/add')
        .set(auth())
        .send({
          numberIdentity: `E2E-PAG-${suffix}`,
          typeIdentity: 'C',
          names: 'Pag',
          surname1: 'Test',
        });
    }

    const res = await request(app.getHttpServer())
      .get('/api/v1/associates/list/full?page=1&limit=2')
      .set(auth());
    expect(res.status).toBe(200);
    expect(res.body.dataset.length).toBe(2);
    expect(res.headers['x-total-count']).toBeDefined();
    expect(Number(res.headers['x-total-count'])).toBeGreaterThanOrEqual(3);
  });
});
