import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { loginAsAdmin } from './lib/auth-helper';
import { bootstrapTestApp } from './lib/bootstrap-app';

/**
 * Requiere Chromium con sus librerías del sistema (libnspr4, libnss3, ...).
 * En CI (imagen Docker de la Fase 10) están disponibles; en un entorno local
 * sin esas libs, el test se salta en vez de fallar el build.
 */
describe('Reports (e2e)', () => {
  let app: INestApplication;
  let token: string;
  let chromiumAvailable = true;

  beforeAll(async () => {
    app = await bootstrapTestApp();
    token = await loginAsAdmin(app);
    const auth = { Authorization: `Bearer ${token}` };

    await request(app.getHttpServer())
      .post('/api/v1/associates/add')
      .set(auth)
      .send({ numberIdentity: 'PDF-001', typeIdentity: 'C', names: 'Reporte', surname1: 'Pdf' });

    try {
      const puppeteer = await import('puppeteer');
      const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
      await browser.close();
    } catch {
      chromiumAvailable = false;
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it('generates a valid PDF for an associate', async () => {
    if (!chromiumAvailable) {
      console.warn(
        'Chromium no disponible en este entorno — se omite el test de generación de PDF',
      );
      return;
    }

    const res = await request(app.getHttpServer())
      .post('/api/v1/associates/PDF-001/generate-document')
      .set({ Authorization: `Bearer ${token}` })
      .buffer(true)
      .parse((response: any, callback: any) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => callback(null, Buffer.concat(chunks)));
      })
      .send({ typeFormat: 'Test', location: 'Bogota' });

    expect(res.status).toBe(201);
    expect(res.headers['content-type']).toContain('application/pdf');
    expect((res.body as Buffer).subarray(0, 4).toString()).toBe('%PDF');
  });
});
