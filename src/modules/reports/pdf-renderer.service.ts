import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Handlebars from 'handlebars';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import puppeteer, { Browser } from 'puppeteer';

const TEMPLATE_DIR = join(__dirname, 'templates', 'format-v3');

// Límite de páginas de Chromium abiertas a la vez: acota el pico de memoria
// del proceso (relevante en entornos con memoria fija, p.ej. Cloud Run).
const MAX_CONCURRENT_PAGES = 2;
const RENDER_TIMEOUT_MS = 15_000;

/**
 * Renderiza el PDF de afiliación (FORMATO VERSION 3) con Puppeteer +
 * Handlebars, en reemplazo directo de jsreport-chrome-pdf (mismo motor
 * Chromium, sin el runtime adicional de jsreport).
 */
@Injectable()
export class PdfRendererService implements OnModuleDestroy {
  private browserPromise: Promise<Browser> | null = null;
  private readonly template: HandlebarsTemplateDelegate;
  private readonly bootstrapCss: string;
  private readonly logoDataUri: string;

  private activePages = 0;
  private readonly pageWaitQueue: Array<() => void> = [];

  constructor(private readonly config: ConfigService) {
    Handlebars.registerHelper('onMoney', (value: number) =>
      typeof value === 'number' ? value.toLocaleString('en-en') : value,
    );

    const templateSource = readFileSync(join(TEMPLATE_DIR, 'format.hbs'), 'utf-8');
    this.template = Handlebars.compile(templateSource);
    this.bootstrapCss = readFileSync(join(TEMPLATE_DIR, 'assets', 'bootstrap.min.css'), 'utf-8');

    const logoBuffer = readFileSync(join(TEMPLATE_DIR, 'assets', 'logo-cointramin.png'));
    this.logoDataUri = `data:image/png;base64,${logoBuffer.toString('base64')}`;
  }

  private async getBrowser(): Promise<Browser> {
    if (!this.browserPromise) {
      const executablePath = this.config.get<string>('chromiumPath');
      this.browserPromise = puppeteer
        .launch({
          headless: true,
          executablePath: executablePath || undefined,
          args: ['--no-sandbox', '--disable-dev-shm-usage'],
        })
        .catch((err) => {
          // Permite reintentar en la próxima llamada en vez de dejar el
          // servicio roto hasta un reinicio del proceso.
          this.browserPromise = null;
          throw err;
        });
    }

    const browser = await this.browserPromise;
    if (!browser.connected) {
      // Chromium crasheó o se desconectó: descartar y relanzar.
      this.browserPromise = null;
      return this.getBrowser();
    }
    return browser;
  }

  private async acquirePageSlot(): Promise<void> {
    if (this.activePages < MAX_CONCURRENT_PAGES) {
      this.activePages++;
      return;
    }
    await new Promise<void>((resolve) => this.pageWaitQueue.push(resolve));
    this.activePages++;
  }

  private releasePageSlot(): void {
    this.activePages--;
    const next = this.pageWaitQueue.shift();
    if (next) next();
  }

  async renderAffiliationPdf(data: Record<string, unknown>): Promise<Buffer> {
    const html = this.template({
      ...data,
      bootstrapCss: this.bootstrapCss,
      logoDataUri: this.logoDataUri,
    });

    await this.acquirePageSlot();
    try {
      const browser = await this.getBrowser();
      const page = await browser.newPage();
      try {
        await page.setContent(html, {
          waitUntil: 'domcontentloaded',
          timeout: RENDER_TIMEOUT_MS,
        });
        const pdf = await page.pdf({
          format: 'Letter',
          displayHeaderFooter: false,
          printBackground: true,
          margin: { top: '0.5cm', left: '0cm', bottom: '0cm', right: '0.15cm' },
          timeout: RENDER_TIMEOUT_MS,
        });
        return Buffer.from(pdf);
      } finally {
        await page.close();
      }
    } finally {
      this.releasePageSlot();
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.browserPromise) {
      const browser = await this.browserPromise;
      await browser.close();
    }
  }
}
