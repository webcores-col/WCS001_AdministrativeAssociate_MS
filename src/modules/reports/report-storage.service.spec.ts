import { ReportStorageService } from './report-storage.service';

const uploadMock = jest.fn();
const createClientMock = jest.fn((_url: string, _key: string) => ({
  storage: { from: jest.fn(() => ({ upload: uploadMock })) },
}));

jest.mock('@supabase/supabase-js', () => ({
  createClient: (url: string, key: string) => createClientMock(url, key),
}));

describe('ReportStorageService', () => {
  let config: { get: jest.Mock };

  beforeEach(() => {
    uploadMock.mockReset();
    createClientMock.mockClear();
    config = { get: jest.fn() };
  });

  const configValues = (overrides: Record<string, unknown>) => {
    const values: Record<string, unknown> = {
      'reportsStorage.enabled': false,
      'reportsStorage.supabaseUrl': undefined,
      'reportsStorage.supabaseServiceRoleKey': undefined,
      'reportsStorage.bucket': 'affiliation-reports',
      ...overrides,
    };
    config.get.mockImplementation((key: string) => values[key]);
  };

  it('es un no-op cuando el respaldo está deshabilitado', async () => {
    configValues({ 'reportsStorage.enabled': false });
    const service = new ReportStorageService(config as any);

    expect(service.isEnabled).toBe(false);
    await expect(service.storeCopy('123', Buffer.from('pdf'))).resolves.toBeUndefined();
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it('sube el PDF al bucket configurado cuando está habilitado', async () => {
    configValues({
      'reportsStorage.enabled': true,
      'reportsStorage.supabaseUrl': 'https://project.supabase.co',
      'reportsStorage.supabaseServiceRoleKey': 'service-role-key',
      'reportsStorage.bucket': 'affiliation-reports',
    });
    uploadMock.mockResolvedValue({ error: null });
    const service = new ReportStorageService(config as any);

    expect(service.isEnabled).toBe(true);
    await service.storeCopy('123', Buffer.from('pdf'));

    expect(createClientMock).toHaveBeenCalledWith(
      'https://project.supabase.co',
      'service-role-key',
    );
    expect(uploadMock).toHaveBeenCalledWith(
      expect.stringMatching(/^123\/\d+\.pdf$/),
      expect.any(Buffer),
      { contentType: 'application/pdf', upsert: false },
    );
  });

  it('no lanza si la subida falla (respaldo best-effort)', async () => {
    configValues({
      'reportsStorage.enabled': true,
      'reportsStorage.supabaseUrl': 'https://project.supabase.co',
      'reportsStorage.supabaseServiceRoleKey': 'service-role-key',
    });
    uploadMock.mockResolvedValue({ error: { message: 'network error' } });
    const service = new ReportStorageService(config as any);

    await expect(service.storeCopy('123', Buffer.from('pdf'))).resolves.toBeUndefined();
  });
});
