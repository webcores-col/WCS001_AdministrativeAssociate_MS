import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Handlebars from 'handlebars';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import puppeteer, { Browser } from 'puppeteer';

const TEMPLATE_DIR = join(__dirname, 'templates', 'format-v3');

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
      this.browserPromise = puppeteer.launch({
        headless: true,
        executablePath: executablePath || undefined,
        args: ['--no-sandbox', '--disable-dev-shm-usage'],
      });
    }
    return this.browserPromise;
  }

  async renderAffiliationPdf(data: Record<string, unknown>): Promise<Buffer> {
    const html = this.template({
      ...data,
      bootstrapCss: this.bootstrapCss,
      logoDataUri: this.logoDataUri,
    });

    const browser = await this.getBrowser();
    const page = await browser.newPage();
    try {
      await page.setContent(html, { waitUntil: 'domcontentloaded' });
      const pdf = await page.pdf({
        format: 'Letter',
        displayHeaderFooter: false,
        printBackground: true,
        margin: { top: '0.5cm', left: '0cm', bottom: '0cm', right: '0.15cm' },
      });
      return Buffer.from(pdf);
    } finally {
      await page.close();
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.browserPromise) {
      const browser = await this.browserPromise;
      await browser.close();
    }
  }
}
