import { CatalogService } from './catalog.service';

function fakeRepository() {
  return {
    metadata: { tableName: 'civil_status' },
    findOne: jest.fn().mockResolvedValue(null),
    create: jest.fn((entity) => entity),
    save: jest.fn((entity) => Promise.resolve({ ...entity, id: 1 })),
    delete: jest.fn().mockResolvedValue({ affected: 1 }),
  } as any;
}

describe('CatalogService', () => {
  it('invalida el cache de catálogos al crear un registro', async () => {
    const repo = fakeRepository();
    const cache = { invalidate: jest.fn() };
    const service = new CatalogService(repo, 'concept', false, cache as any);

    await service.create('E2E', 'Estado E2E');

    expect(cache.invalidate).toHaveBeenCalledWith('civil_status');
  });

  it('invalida el cache de catálogos al eliminar un registro', async () => {
    const repo = fakeRepository();
    const cache = { invalidate: jest.fn() };
    const service = new CatalogService(repo, 'concept', false, cache as any);

    await service.remove('E2E');

    expect(cache.invalidate).toHaveBeenCalledWith('civil_status');
  });

  it('funciona sin cache inyectado (parámetro opcional)', async () => {
    const repo = fakeRepository();
    const service = new CatalogService(repo, 'concept', false);

    await expect(service.create('E2E', 'Estado E2E')).resolves.toBeDefined();
  });
});
