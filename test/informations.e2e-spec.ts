import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { loginAsAdmin } from './lib/auth-helper';
import { bootstrapTestApp } from './lib/bootstrap-app';

/**
 * Cubre el patrón compartido por las 13 secciones del expediente a través
 * de dos representantes: personal-informations (1:1, OneToOneInformationService)
 * y dependents-informations (1:N, OneToManyInformationService). El resto de
 * secciones reutiliza exactamente las mismas bases genéricas.
 */
describe('Informations (e2e)', () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    app = await bootstrapTestApp();
    token = await loginAsAdmin(app);
    await request(app.getHttpServer()).post('/api/v1/associates/add').set(auth()).send({
      numberIdentity: 'E2E-INFO-001',
      typeIdentity: 'C',
      names: 'Info',
      surname1: 'Test',
    });
  });

  afterAll(async () => {
    await app.close();
  });

  function auth() {
    return { Authorization: `Bearer ${token}` };
  }

  it('1:1 — upsert crea, upsert vuelve a actualizar, get refleja el último valor', async () => {
    const beforeAssociate = await request(app.getHttpServer())
      .get('/api/v1/associates/list/E2E-INFO-001')
      .set(auth());
    expect(beforeAssociate.body.dataset.updateData).toBeNull();

    const created = await request(app.getHttpServer())
      .post('/api/v1/associate/personal-informations/add')
      .set(auth())
      .send({
        numberIdentity: 'E2E-INFO-001',
        dExpeditionDate: '2010-01-01',
        birthDate: '1990-01-01',
        socioeconomic: 2,
        profession: 0,
        educationLevel: 'PRIM',
      });
    expect(created.status).toBe(201);

    const afterCreate = await request(app.getHttpServer())
      .get('/api/v1/associates/list/E2E-INFO-001')
      .set(auth());
    expect(afterCreate.body.dataset.updateData).not.toBeNull();

    const updated = await request(app.getHttpServer())
      .post('/api/v1/associate/personal-informations/add')
      .set(auth())
      .send({
        numberIdentity: 'E2E-INFO-001',
        dExpeditionDate: '2010-01-01',
        birthDate: '1990-01-01',
        socioeconomic: 2,
        profession: 0,
        educationLevel: 'SEC',
      });
    expect(updated.status).toBe(201);

    const get = await request(app.getHttpServer())
      .get('/api/v1/associate/personal-informations/E2E-INFO-001')
      .set(auth());
    expect(get.status).toBe(200);
    expect(get.body.dataset.educationLevel).toBe('SEC');
  });

  it('1:N — add, list, remove y remove de un id ya eliminado da 404', async () => {
    const added = await request(app.getHttpServer())
      .post('/api/v1/associate/dependents-informations/add')
      .set(auth())
      .send({
        numberIdentity: 'E2E-INFO-001',
        dependentNumberIdentity: 'E2E-DEP-001',
        names: 'Dependiente Test',
        relationship: 'Hijo',
      });
    expect(added.status).toBe(201);
    const itemId = added.body.dataset.data.id;
    expect(itemId).toBeDefined();

    const list = await request(app.getHttpServer())
      .get('/api/v1/associate/dependents-informations/E2E-INFO-001')
      .set(auth());
    expect(list.status).toBe(200);
    expect(list.body.dataset.some((d: any) => d.id === itemId)).toBe(true);

    const removed = await request(app.getHttpServer())
      .delete(`/api/v1/associate/dependents-informations/E2E-INFO-001/${itemId}`)
      .set(auth());
    expect(removed.status).toBe(200);

    const removeAgain = await request(app.getHttpServer())
      .delete(`/api/v1/associate/dependents-informations/E2E-INFO-001/${itemId}`)
      .set(auth());
    expect(removeAgain.status).toBe(404);
  });
});
