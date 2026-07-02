import { BadRequestException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let usersService: UsersService;
  let usersRepo: any;
  let rolesRepo: any;

  beforeEach(() => {
    usersRepo = {
      findOne: jest.fn(),
      create: jest.fn((entity) => entity),
      save: jest.fn((entity) => Promise.resolve({ id: 1, ...entity })),
    };
    rolesRepo = {
      find: jest.fn().mockResolvedValue([{ id: 1, name: 'viewer', permissions: [] }]),
    };
    usersService = new UsersService(usersRepo, rolesRepo);
  });

  describe('create', () => {
    it('throws Conflict when the username already exists', async () => {
      usersRepo.findOne.mockResolvedValue({ id: 5, username: 'existing' });
      await expect(
        usersService.create({
          employeeCode: 'E1',
          names: 'A',
          username: 'existing',
          password: 'password123',
        } as any),
      ).rejects.toThrow(ConflictException);
    });

    it('hashes the password before persisting', async () => {
      usersRepo.findOne.mockResolvedValue(null);
      const created = await usersService.create({
        employeeCode: 'E1',
        names: 'Ana',
        username: 'ana',
        password: 'plain-password',
      } as any);
      expect(created.password).not.toBe('plain-password');
      expect(await bcrypt.compare('plain-password', created.password)).toBe(true);
    });
  });

  describe('changePassword', () => {
    it('rejects when the current password does not match', async () => {
      const hash = await bcrypt.hash('real-password', 4);
      usersRepo.findOne.mockResolvedValue({ id: 1, username: 'jdoe', password: hash });

      await expect(
        usersService.changePassword({
          username: 'jdoe',
          currentPassword: 'wrong',
          newPassword: 'new-password',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('updates the password when the current one matches', async () => {
      const hash = await bcrypt.hash('real-password', 4);
      const user = { id: 1, username: 'jdoe', password: hash };
      usersRepo.findOne.mockResolvedValue(user);

      await usersService.changePassword({
        username: 'jdoe',
        currentPassword: 'real-password',
        newPassword: 'brand-new-password',
      });

      expect(usersRepo.save).toHaveBeenCalled();
      const saved = usersRepo.save.mock.calls[0][0];
      expect(await bcrypt.compare('brand-new-password', saved.password)).toBe(true);
    });
  });

  describe('permissionsOf / roleNamesOf', () => {
    it('flattens permissions across roles without duplicates', () => {
      const user = {
        roles: [
          { name: 'a', permissions: [{ code: 'x:read' }, { code: 'x:write' }] },
          { name: 'b', permissions: [{ code: 'x:read' }] },
        ],
      } as any;
      expect(usersService.permissionsOf(user).sort()).toEqual(['x:read', 'x:write']);
      expect(usersService.roleNamesOf(user)).toEqual(['a', 'b']);
    });
  });
});
