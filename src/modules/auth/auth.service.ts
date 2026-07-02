import { ConfigService } from '@nestjs/config';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { LessThan, Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { RefreshToken } from './entities/refresh-token.entity';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

interface RequestMeta {
  userAgent?: string;
  ip?: string;
}

const REFRESH_TOKEN_BYTES = 48;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    @InjectRepository(RefreshToken) private readonly refreshTokens: Repository<RefreshToken>,
  ) {}

  async validateCredentials(username: string, password: string): Promise<User> {
    const user = await this.usersService.findByUsername(username);
    if (!user) throw new UnauthorizedException('Credenciales inválidas');

    const matches = await bcrypt.compare(password, user.password);
    if (!matches) throw new UnauthorizedException('Credenciales inválidas');

    return user;
  }

  async issueTokenPair(user: User, meta: RequestMeta = {}): Promise<TokenPair> {
    const familyId = randomUUID();
    return this.issueTokenPairForFamily(user, familyId, meta);
  }

  private async issueTokenPairForFamily(
    user: User,
    familyId: string,
    meta: RequestMeta,
  ): Promise<TokenPair> {
    const roles = this.usersService.roleNamesOf(user);
    const permissions = this.usersService.permissionsOf(user);

    const accessToken = this.jwt.sign(
      { sub: user.id, username: user.username, roles, permissions },
      {
        secret: this.config.get<string>('jwt.accessSecret'),
        expiresIn: this.config.get<string>('jwt.accessTtl') as JwtSignOptions['expiresIn'],
      },
    );

    const rawRefreshToken = randomBytes(REFRESH_TOKEN_BYTES).toString('hex');
    const refreshTtlDays = this.config.get<number>('jwt.refreshTtlDays') ?? 14;
    const expiresAt = new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000);

    await this.refreshTokens.save(
      this.refreshTokens.create({
        userId: user.id,
        tokenHash: this.hashToken(rawRefreshToken),
        familyId,
        expiresAt,
        userAgent: meta.userAgent ?? null,
        ip: meta.ip ?? null,
      }),
    );

    return { accessToken, refreshToken: rawRefreshToken };
  }

  /**
   * Rotación de refresh token. Si el token presentado ya fue usado
   * (revoked_at set), se asume robo y se revoca toda la familia.
   */
  async refresh(rawRefreshToken: string, meta: RequestMeta = {}): Promise<TokenPair> {
    const tokenHash = this.hashToken(rawRefreshToken);
    const stored = await this.refreshTokens.findOne({ where: { tokenHash } });

    if (!stored) throw new UnauthorizedException('Refresh token inválido');

    if (stored.revokedAt || stored.expiresAt < new Date()) {
      await this.revokeFamily(stored.familyId);
      throw new UnauthorizedException('Refresh token inválido o reutilizado');
    }

    stored.revokedAt = new Date();
    await this.refreshTokens.save(stored);

    const user = await this.usersService.findById(stored.userId);
    return this.issueTokenPairForFamily(user, stored.familyId, meta);
  }

  async logout(rawRefreshToken: string): Promise<void> {
    const tokenHash = this.hashToken(rawRefreshToken);
    const stored = await this.refreshTokens.findOne({ where: { tokenHash } });
    if (stored) await this.revokeFamily(stored.familyId);
  }

  private async revokeFamily(familyId: string): Promise<void> {
    await this.refreshTokens.update({ familyId }, { revokedAt: new Date() });
  }

  private hashToken(raw: string): string {
    return createHash('sha256').update(raw).digest('hex');
  }

  async purgeExpiredTokens(): Promise<void> {
    await this.refreshTokens.delete({ expiresAt: LessThan(new Date()) });
  }
}
