import { ConflictException, NotFoundException } from '@nestjs/common';
import { AssociatesService } from './associates.service';

describe('AssociatesService', () => {
  let service: AssociatesService;
  let associatesRepo: any;
  let contributionsRepo: any;

  beforeEach(() => {
    associatesRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((entity) => entity),
      save: jest.fn((entity) => Promise.resolve({ id: 1, ...entity })),
      update: jest.fn(),
      delete: jest.fn(),
    };
    contributionsRepo = { findOne: jest.fn(), create: jest.fn((e) => e), save: jest.fn((e) => e) };
    service = new AssociatesService(associatesRepo, contributionsRepo);
  });

  describe('create', () => {
    it('throws Conflict when an associate with the same identity already exists', async () => {
      associatesRepo.findOne.mockResolvedValue({ id: 1, numberIdentity: '123' });
      await expect(
        service.create(
          { numberIdentity: '123', typeIdentity: 'C', names: 'X', surname1: 'Y' } as any,
          'jdoe',
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('creates the associate stamping createdBy with the requesting user', async () => {
      associatesRepo.findOne.mockResolvedValue(null);
      const created = await service.create(
        { numberIdentity: '123', typeIdentity: 'C', names: 'X', surname1: 'Y' } as any,
        'jdoe',
      );
      expect(created.createdBy).toBe('jdoe');
    });
  });

  describe('resolveId', () => {
    it('throws NotFound when the number_identity does not exist', async () => {
      associatesRepo.findOne.mockResolvedValue(null);
      await expect(service.resolveId('does-not-exist')).rejects.toThrow(NotFoundException);
    });

    it('returns the internal id for a known number_identity', async () => {
      associatesRepo.findOne.mockResolvedValue({ id: 42, numberIdentity: '999' });
      await expect(service.resolveId('999')).resolves.toBe(42);
    });
  });

  describe('remove', () => {
    it('deletes by internal id after resolving number_identity', async () => {
      associatesRepo.findOne.mockResolvedValue({ id: 7, numberIdentity: '999' });
      await service.remove('999');
      expect(associatesRepo.delete).toHaveBeenCalledWith({ id: 7 });
    });
  });
});
