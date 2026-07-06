import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { loginAsAdmin } from './lib/auth-helper';
import { bootstrapTestApp } from './lib/bootstrap-app';

/**
 * Cubre el flujo de arranque de usuarios descrito en el README: registro
 * sin roles cae en 'viewer' (mínimo privilegio), y una vez el admin asigna
 * un rol con más permisos, el usuario debe volver a hacer login para que
 * el nuevo JWT refleje los permisos actualizados.
 */
describe('Users (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;

  beforeAll(async () => {
    app = await bootstrapTestApp();
    adminToken = await loginAsAdmin(app);
  });

  afterAll(async () => {
    await app.close();
  });

  const adminAuth = () => ({ Authorization: `Bearer ${adminToken}` });

  async function login(username: string, password: string): Promise<string> {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ username, password });
    return res.body.dataset.accessToken;
  }

  it('registra un usuario sin roles -> viewer por defecto, mínimo privilegio', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/users/register')
      .set(adminAuth())
      .send({
        employeeCode: 'E2E-EMP-001',
        names: 'Usuario',
        username: 'e2e_viewer_user',
        password: 'ViewerPass123*',
      });
    expect(created.status).toBe(201);
    expect(created.body.dataset.user.roles.map((r: any) => r.name)).toEqual(['viewer']);

    const viewerToken = await login('e2e_viewer_user', 'ViewerPass123*');
    expect(viewerToken).toBeDefined();

    // viewer no tiene associates:write ni users:read
    const forbiddenWrite = await request(app.getHttpServer())
      .post('/api/v1/associates/add')
      .set({ Authorization: `Bearer ${viewerToken}` })
      .send({ numberIdentity: 'E2E-U-001', typeIdentity: 'C', names: 'X', surname1: 'Y' });
    expect(forbiddenWrite.status).toBe(403);

    const forbiddenList = await request(app.getHttpServer())
      .get('/api/v1/users/list')
      .set({ Authorization: `Bearer ${viewerToken}` });
    expect(forbiddenList.status).toBe(403);
  });

  it('asignar un rol nuevo requiere volver a hacer login para que el JWT refleje los permisos', async () => {
    const created = await request(app.getHttpServer())
      .post('/api/v1/users/register')
      .set(adminAuth())
      .send({
        employeeCode: 'E2E-EMP-002',
        names: 'Usuario Operador',
        username: 'e2e_operator_user',
        password: 'OperatorPass123*',
      });
    const userId = created.body.dataset.user.id;

    const assign = await request(app.getHttpServer())
      .put(`/api/v1/users/${userId}/roles`)
      .set(adminAuth())
      .send({ roles: ['operator'] });
    expect(assign.status).toBe(200);
    expect(assign.body.dataset.roles.map((r: any) => r.name)).toEqual(['operator']);

    const operatorToken = await login('e2e_operator_user', 'OperatorPass123*');

    const allowedWrite = await request(app.getHttpServer())
      .post('/api/v1/associates/add')
      .set({ Authorization: `Bearer ${operatorToken}` })
      .send({ numberIdentity: 'E2E-U-002', typeIdentity: 'C', names: 'X', surname1: 'Y' });
    expect(allowedWrite.status).toBe(201);
  });

  it('rechaza el registro de usuarios sin un token con permiso users:write', async () => {
    const res = await request(app.getHttpServer()).post('/api/v1/users/register').send({
      employeeCode: 'E2E-EMP-003',
      names: 'Sin Auth',
      username: 'e2e_noauth_user',
      password: 'NoAuthPass123*',
    });
    expect(res.status).toBe(401);
  });
});
