import { PdfRendererService } from './pdf-renderer.service';

const launchMock = jest.fn();

jest.mock('puppeteer', () => ({
  __esModule: true,
  default: { launch: (...args: unknown[]) => launchMock(...args) },
}));

function fakePage() {
  return {
    setContent: jest.fn().mockResolvedValue(undefined),
    pdf: jest.fn().mockResolvedValue(Buffer.from('%PDF-fake')),
    close: jest.fn().mockResolvedValue(undefined),
  };
}

function fakeBrowser(overrides: Partial<{ connected: boolean }> = {}) {
  return {
    connected: overrides.connected ?? true,
    newPage: jest.fn().mockImplementation(async () => fakePage()),
    close: jest.fn().mockResolvedValue(undefined),
  };
}

describe('PdfRendererService', () => {
  let config: { get: jest.Mock };

  beforeEach(() => {
    launchMock.mockReset();
    config = { get: jest.fn().mockReturnValue(undefined) };
  });

  it('relanza Chromium en el siguiente render si el launch anterior falló', async () => {
    launchMock.mockRejectedValueOnce(new Error('spawn ENOENT'));
    const browser = fakeBrowser();
    launchMock.mockResolvedValueOnce(browser);

    const service = new PdfRendererService(config as any);

    await expect(service.renderAffiliationPdf({})).rejects.toThrow('spawn ENOENT');
    await expect(service.renderAffiliationPdf({})).resolves.toBeInstanceOf(Buffer);

    expect(launchMock).toHaveBeenCalledTimes(2);
  });

  it('relanza Chromium si el browser cacheado quedó desconectado', async () => {
    const disconnected = fakeBrowser({ connected: false });
    const reconnected = fakeBrowser({ connected: true });
    launchMock.mockResolvedValueOnce(disconnected).mockResolvedValueOnce(reconnected);

    const service = new PdfRendererService(config as any);

    const pdf = await service.renderAffiliationPdf({});

    expect(pdf).toBeInstanceOf(Buffer);
    expect(launchMock).toHaveBeenCalledTimes(2);
    expect(reconnected.newPage).toHaveBeenCalledTimes(1);
    expect(disconnected.newPage).not.toHaveBeenCalled();
  });

  it('no abre más de MAX_CONCURRENT_PAGES páginas simultáneas', async () => {
    const browser = fakeBrowser();
    let openPages = 0;
    let maxObserved = 0;
    const pending: Array<() => void> = [];

    browser.newPage.mockImplementation(async () => {
      openPages++;
      maxObserved = Math.max(maxObserved, openPages);
      const page = fakePage();
      page.pdf.mockImplementation(
        () =>
          new Promise((resolve) =>
            pending.push(() => {
              openPages--;
              resolve(Buffer.from('%PDF-fake'));
            }),
          ),
      );
      return page;
    });
    launchMock.mockResolvedValue(browser);

    const service = new PdfRendererService(config as any);

    const renders = [
      service.renderAffiliationPdf({}),
      service.renderAffiliationPdf({}),
      service.renderAffiliationPdf({}),
    ];

    // Deja que las promesas en curso avancen hasta quedar bloqueadas en pdf().
    await new Promise((resolve) => setImmediate(resolve));
    expect(openPages).toBe(2);

    // Libera una a la vez hasta drenar la cola.
    while (pending.length > 0) {
      pending[0]();
      pending.shift();
      await new Promise((resolve) => setImmediate(resolve));
    }

    await Promise.all(renders);
    expect(maxObserved).toBe(2);
  });
});
