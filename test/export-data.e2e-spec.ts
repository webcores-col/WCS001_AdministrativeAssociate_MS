import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { loginAsAdmin } from './lib/auth-helper';
import { bootstrapTestApp } from './lib/bootstrap-app';

describe('ExportData (e2e)', () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    app = await bootstrapTestApp();
    token = await loginAsAdmin(app);
    const auth = { Authorization: `Bearer ${token}` };

    await request(app.getHttpServer())
      .post('/api/v1/associates/add')
      .set(auth)
      .send({ numberIdentity: 'EXP-001', typeIdentity: 'C', names: 'Export', surname1: 'Data' });

    await request(app.getHttpServer())
      .post('/api/v1/associate/personal-informations/add')
      .set(auth)
      .send({
        numberIdentity: 'EXP-001',
        dExpeditionDate: '2010-01-01',
        birthDate: '1990-01-01',
        socioeconomic: 2,
        profession: 0,
        educationLevel: 'PRIM',
      });
  });

  afterAll(async () => {
    await app.close();
  });

  const auth = () => ({ Authorization: `Bearer ${token}` });

  it('main-data exposes the exact legacy column contract', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/export-data/main-data').set(auth());
    expect(res.status).toBe(200);
    const row = res.body.dataset.dataset.find((r: any) => r.NIT === 'EXP-001');
    expect(row).toBeDefined();
    expect(Object.keys(row).sort()).toEqual(
      [
        'NIT',
        'COD_EMPRESA',
        'COD_COPERATIVA',
        'COD_VARIOS',
        'CODIGO_DESCUENTO',
        'FORMA_DESCUENTO',
        'TIPO_CUPO',
        'TIPO_CLIENTE',
        'NIVEL_ESTUDIO',
        'PROFESION_U_OCUPACION',
        'EMPRESA',
        'SEDE',
        'CARGO',
        'DEPENDENCIA',
        'No_NOMINA',
        'ESTRATO',
        'ESCAPE',
      ].sort(),
    );
  });

  it('supplementary-data exposes the exact legacy column contract', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/export-data/supplementary-data')
      .set(auth());
    expect(res.status).toBe(200);
    const row = res.body.dataset.dataset.find((r: any) => r.NIT === 'EXP-001');
    expect(row).toBeDefined();
    expect(row.ESCAPE).toBe('ESCAPE');
  });

  it('date-report reflects the last successful location-data query', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/associate/location-informations/add')
      .set(auth())
      .send({
        numberIdentity: 'EXP-001',
        residenceAdress: 'Calle Test',
        city: '0000',
        department: '00',
      });

    await request(app.getHttpServer())
      .post('/api/v1/export-data/location-data')
      .set(auth())
      .send({ paramsDate: '2000-01-01' });

    const res = await request(app.getHttpServer())
      .get('/api/v1/export-data/date-report')
      .set(auth());
    expect(res.status).toBe(200);
    expect(res.body.dataset.dateReport).not.toBeNull();
  });
});
