import { ConflictException, NotFoundException } from '@nestjs/common';
import { NotesService } from './notes.service';

describe('NotesService', () => {
  let service: NotesService;
  let notesRepo: any;
  let associatesService: any;

  beforeEach(() => {
    notesRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((entity) => entity),
      save: jest.fn((entity) => Promise.resolve({ id: 1, ...entity })),
      delete: jest.fn(),
    };
    associatesService = { resolveId: jest.fn() };
    service = new NotesService(notesRepo, associatesService);
  });

  describe('create', () => {
    it('rejects a duplicate note (same associate, type and codeudores)', async () => {
      associatesService.resolveId.mockResolvedValueOnce(1); // titular
      notesRepo.findOne.mockResolvedValue({ id: 10 });

      await expect(
        service.create({ numberIdentity: '111', typeNote: 'PAG1' } as any),
      ).rejects.toThrow(ConflictException);
    });

    it('creates the note when no duplicate exists', async () => {
      associatesService.resolveId.mockResolvedValueOnce(1);
      notesRepo.findOne.mockResolvedValue(null);

      const note = await service.create({ numberIdentity: '111', typeNote: 'PAG1' } as any);
      expect(note.associateId).toBe(1);
      expect(notesRepo.save).toHaveBeenCalled();
    });

    it('resolves codeudor identities to internal ids', async () => {
      associatesService.resolveId
        .mockResolvedValueOnce(1) // titular
        .mockResolvedValueOnce(2) // codeudor1
        .mockResolvedValueOnce(3); // codeudor2
      notesRepo.findOne.mockResolvedValue(null);

      const note = await service.create({
        numberIdentity: '111',
        typeNote: 'PAG1',
        codeudor1: '222',
        codeudor2: '333',
      } as any);
      expect(note.codeudor1Id).toBe(2);
      expect(note.codeudor2Id).toBe(3);
    });
  });

  describe('remove', () => {
    it('throws NotFound when no row was affected', async () => {
      notesRepo.delete.mockResolvedValue({ affected: 0 });
      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });

    it('resolves when a row was deleted', async () => {
      notesRepo.delete.mockResolvedValue({ affected: 1 });
      await expect(service.remove(1)).resolves.toBeUndefined();
    });
  });
});
