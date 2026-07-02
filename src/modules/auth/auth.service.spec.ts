import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;
  let config: ConfigService;
  let refreshTokens: any;

  const user = {
    id: 1,
    username: 'jdoe',
    password: '',
    roles: [{ name: 'operator', permissions: [{ code: 'associates:read' }] }],
  } as any;

  beforeEach(async () => {
    user.password = await bcrypt.hash('correct-password', 4);

    usersService = {
      findByUsername: jest.fn(),
      findById: jest.fn(),
      roleNamesOf: jest.fn().mockReturnValue(['operator']),
      permissionsOf: jest.fn().mockReturnValue(['associates:read']),
    } as any;

    jwtService = { sign: jest.fn().mockReturnValue('signed-jwt') } as any;

    config = {
      get: jest.fn((key: string) => {
        const values: Record<string, unknown> = {
          'jwt.accessSecret': 'secret',
          'jwt.accessTtl': '15m',
          'jwt.refreshTtlDays': 14,
        };
        return values[key];
      }),
    } as any;

    const store = new Map<string, any>();
    refreshTokens = {
      save: jest.fn((entity) => {
        const saved = { id: String(store.size + 1), revokedAt: null, ...entity };
        store.set(saved.tokenHash, saved);
        return Promise.resolve(saved);
      }),
      create: jest.fn((entity) => entity),
      findOne: jest.fn(({ where: { tokenHash } }) => Promise.resolve(store.get(tokenHash) ?? null)),
      update: jest.fn(({ familyId }, patch) => {
        for (const [, v] of store) {
          if (v.familyId === familyId) Object.assign(v, patch);
        }
        return Promise.resolve({ affected: 1 });
      }),
      delete: jest.fn(),
    };

    authService = new AuthService(usersService, jwtService, config, refreshTokens);
  });

  describe('validateCredentials', () => {
    it('returns the user when the password matches', async () => {
      usersService.findByUsername.mockResolvedValue(user);
      const result = await authService.validateCredentials('jdoe', 'correct-password');
      expect(result).toBe(user);
    });

    it('throws Unauthorized when the user does not exist', async () => {
      usersService.findByUsername.mockResolvedValue(null);
      await expect(authService.validateCredentials('ghost', 'x')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('throws Unauthorized when the password does not match', async () => {
      usersService.findByUsername.mockResolvedValue(user);
      await expect(authService.validateCredentials('jdoe', 'wrong-password')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('refresh', () => {
    it('rotates the token: the old one stops working and a new one is issued', async () => {
      usersService.findById.mockResolvedValue(user);
      const { refreshToken } = await authService.issueTokenPair(user);

      const rotated = await authService.refresh(refreshToken);
      expect(rotated.refreshToken).not.toBe(refreshToken);

      // el token viejo ya está revocado -> reutilizarlo debe fallar
      await expect(authService.refresh(refreshToken)).rejects.toThrow(UnauthorizedException);
    });

    it('revokes the whole family when a revoked token is reused (theft detection)', async () => {
      usersService.findById.mockResolvedValue(user);
      const { refreshToken: original } = await authService.issueTokenPair(user);
      const { refreshToken: rotated } = await authService.refresh(original);

      // reusar el token original (ya revocado) debe invalidar también el rotado
      await expect(authService.refresh(original)).rejects.toThrow(UnauthorizedException);
      await expect(authService.refresh(rotated)).rejects.toThrow(UnauthorizedException);
    });

    it('rejects an unknown refresh token', async () => {
      await expect(authService.refresh('does-not-exist')).rejects.toThrow(UnauthorizedException);
    });
  });
});
