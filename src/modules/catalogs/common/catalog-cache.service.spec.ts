import { CatalogCacheService } from './catalog-cache.service';

function fakeRepository(rows: Array<{ code: string; name: string }>, tableName = 'departments') {
  return {
    metadata: { tableName },
    find: jest.fn().mockResolvedValue(rows),
  } as any;
}

describe('CatalogCacheService', () => {
  it('devuelve null sin consultar el repositorio si el código es null/undefined/vacío', async () => {
    const service = new CatalogCacheService();
    const repo = fakeRepository([{ code: '1', name: 'Bogotá' }]);

    expect(await service.getLabel(repo, null, 'name')).toBeNull();
    expect(await service.getLabel(repo, undefined, 'name')).toBeNull();
    expect(await service.getLabel(repo, '', 'name')).toBeNull();
    expect(repo.find).not.toHaveBeenCalled();
  });

  it('carga la tabla una sola vez y sirve lookups posteriores desde cache', async () => {
    const service = new CatalogCacheService();
    const repo = fakeRepository([
      { code: '1', name: 'Bogotá' },
      { code: '2', name: 'Medellín' },
    ]);

    expect(await service.getLabel(repo, '1', 'name')).toBe('Bogotá');
    expect(await service.getLabel(repo, '2', 'name')).toBe('Medellín');
    expect(await service.getLabel(repo, '1', 'name')).toBe('Bogotá');

    expect(repo.find).toHaveBeenCalledTimes(1);
  });

  it('invalidate fuerza un refetch en el siguiente lookup', async () => {
    const service = new CatalogCacheService();
    const repo = fakeRepository([{ code: '1', name: 'Bogotá' }]);

    expect(await service.getLabel(repo, '1', 'name')).toBe('Bogotá');
    expect(repo.find).toHaveBeenCalledTimes(1);

    service.invalidate(repo.metadata.tableName);

    repo.find.mockResolvedValue([{ code: '1', name: 'Bogotá (actualizado)' }]);
    expect(await service.getLabel(repo, '1', 'name')).toBe('Bogotá (actualizado)');
    expect(repo.find).toHaveBeenCalledTimes(2);
  });

  it('devuelve null si el código no existe en la tabla', async () => {
    const service = new CatalogCacheService();
    const repo = fakeRepository([{ code: '1', name: 'Bogotá' }]);

    expect(await service.getLabel(repo, '999', 'name')).toBeNull();
  });
});
