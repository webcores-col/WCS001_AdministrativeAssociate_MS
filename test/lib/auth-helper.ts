import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { E2E_ADMIN_PASSWORD, E2E_ADMIN_USERNAME } from '../global-setup';

export async function loginAsAdmin(app: INestApplication): Promise<string> {
  const res = await request(app.getHttpServer())
    .post('/api/v1/auth/login')
    .send({ username: E2E_ADMIN_USERNAME, password: E2E_ADMIN_PASSWORD });
  return res.body.dataset.accessToken;
}
