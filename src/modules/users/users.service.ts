import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { In, Repository } from 'typeorm';
import { AssignRolesDto } from './dto/assign-roles.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { Role } from './entities/role.entity';
import { User } from './entities/user.entity';

const BCRYPT_COST = 12;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Role) private readonly roles: Repository<Role>,
  ) {}

  async findByUsername(username: string): Promise<User | null> {
    return this.users.findOne({ where: { username: username.toLowerCase() } });
  }

  async findById(id: number): Promise<User> {
    const user = await this.users.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async list(): Promise<User[]> {
    return this.users.find({ order: { createdAt: 'DESC' } });
  }

  async create(dto: CreateUserDto): Promise<User> {
    const existing = await this.findByUsername(dto.username);
    if (existing) throw new ConflictException('El nombre de usuario ya existe');

    const roleNames = dto.roles?.length ? dto.roles : ['viewer'];
    const roles = await this.roles.find({ where: { name: In(roleNames) } });
    if (roles.length !== roleNames.length) {
      throw new BadRequestException('Uno o más roles no existen');
    }

    const user = this.users.create({
      employeeCode: dto.employeeCode,
      names: dto.names,
      surnames: dto.surnames ?? null,
      username: dto.username.toLowerCase(),
      password: await bcrypt.hash(dto.password, BCRYPT_COST),
      image: dto.image ?? null,
      roles,
    });
    return this.users.save(user);
  }

  async assignRoles(userId: number, dto: AssignRolesDto): Promise<User> {
    const user = await this.findById(userId);
    const roles = await this.roles.find({ where: { name: In(dto.roles) } });
    if (roles.length !== dto.roles.length) {
      throw new BadRequestException('Uno o más roles no existen');
    }
    user.roles = roles;
    return this.users.save(user);
  }

  async changePassword(dto: ChangePasswordDto): Promise<void> {
    const user = await this.findByUsername(dto.username);
    if (!user) throw new NotFoundException('Usuario no encontrado');

    const matches = await bcrypt.compare(dto.currentPassword, user.password);
    if (!matches) throw new BadRequestException('La contraseña actual no es correcta');

    user.password = await bcrypt.hash(dto.newPassword, BCRYPT_COST);
    await this.users.save(user);
  }

  permissionsOf(user: User): string[] {
    const set = new Set<string>();
    for (const role of user.roles ?? []) {
      for (const permission of role.permissions ?? []) {
        set.add(permission.code);
      }
    }
    return Array.from(set);
  }

  roleNamesOf(user: User): string[] {
    return (user.roles ?? []).map((r) => r.name);
  }
}
