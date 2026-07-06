import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { Contribution } from '../informations/entities/contribution.entity';
import { Associate } from './entities/associate.entity';
import { CreateAssociateDto } from './dto/create-associate.dto';
import { UpdateAssociateDto } from './dto/update-associate.dto';
import { UpsertContributionDto } from './dto/upsert-contribution.dto';

const RECENT_LIST_LIMIT = 20;

@Injectable()
export class AssociatesService {
  constructor(
    @InjectRepository(Associate) private readonly associates: Repository<Associate>,
    @InjectRepository(Contribution) private readonly contributions: Repository<Contribution>,
  ) {}

  /**
   * Resuelve el identificador público (cédula) al id interno.
   * La API sigue exponiendo number_identity; esta es la única función
   * que conoce el mapeo hacia la PK surrogate.
   */
  async resolveId(numberIdentity: string): Promise<number> {
    const associate = await this.associates.findOne({ where: { numberIdentity } });
    if (!associate) throw new NotFoundException('No existe un asociado con esta identificación');
    return associate.id;
  }

  async create(dto: CreateAssociateDto, createdByUsername: string): Promise<Associate> {
    const existing = await this.associates.findOne({
      where: { numberIdentity: dto.numberIdentity, typeIdentity: dto.typeIdentity },
    });
    if (existing) {
      throw new ConflictException(
        'Ya existe un asociado registrado con esta identificación. Verifique su información',
      );
    }

    const associate = this.associates.create({
      numberIdentity: dto.numberIdentity,
      typeIdentity: dto.typeIdentity,
      names: dto.names,
      surname1: dto.surname1,
      surname2: dto.surname2 ?? '---',
      dateBirth: dto.dateBirth ?? null,
      createdBy: createdByUsername,
    });
    return this.associates.save(associate);
  }

  /** Últimos actualizados (equivalente a GET /associates/list del legacy). */
  async listRecent(): Promise<Associate[]> {
    return this.associates.find({
      take: RECENT_LIST_LIMIT,
      order: { updateData: 'DESC' },
      relations: ['typeIdentityRef', 'statusRef'],
    });
  }

  /**
   * Sin `pagination`, conserva el comportamiento actual (todas las filas,
   * sin total). Con `pagination`, aplica skip/take y devuelve el total para
   * que el controlador lo exponga en el header X-Total-Count.
   */
  async listFull(pagination?: { page: number; limit: number }): Promise<{
    data: Associate[];
    total?: number;
  }> {
    if (!pagination) {
      const data = await this.associates.find({ order: { updatedAt: 'DESC' } });
      return { data };
    }
    const [data, total] = await this.associates.findAndCount({
      order: { updatedAt: 'DESC' },
      skip: (pagination.page - 1) * pagination.limit,
      take: pagination.limit,
    });
    return { data, total };
  }

  async findByNumberIdentity(numberIdentity: string): Promise<Associate> {
    const associate = await this.associates.findOne({
      where: { numberIdentity },
      relations: ['typeIdentityRef', 'statusRef'],
    });
    if (!associate) throw new NotFoundException('No existe un asociado con el ID especificado');
    return associate;
  }

  async update(numberIdentity: string, dto: UpdateAssociateDto): Promise<Associate> {
    const associate = await this.findByNumberIdentity(numberIdentity);
    Object.assign(associate, {
      ...(dto.numberIdentity !== undefined && { numberIdentity: dto.numberIdentity }),
      ...(dto.typeIdentity !== undefined && { typeIdentity: dto.typeIdentity }),
      ...(dto.names !== undefined && { names: dto.names }),
      ...(dto.surname1 !== undefined && { surname1: dto.surname1 }),
      ...(dto.surname2 !== undefined && { surname2: dto.surname2 }),
      ...(dto.dateBirth !== undefined && { dateBirth: dto.dateBirth }),
    });
    return this.associates.save(associate);
  }

  /**
   * Marca el expediente como actualizado (usado por exportData y por las
   * secciones de informations). Acepta un EntityManager opcional para que
   * los llamadores dentro de una transacción (upsert/add/remove de
   * informations) puedan incluir este update en la misma unidad atómica.
   */
  async touchUpdateData(associateId: number, manager?: EntityManager): Promise<void> {
    const repo = manager ? manager.getRepository(Associate) : this.associates;
    await repo.update({ id: associateId }, { updateData: new Date() });
  }

  /**
   * Elimina el asociado. Las tablas del expediente y notes tienen
   * ON DELETE CASCADE / SET NULL hacia associates(id) (ver migración),
   * por lo que la base de datos se encarga de la limpieza en cascada
   * (reemplaza el procedimiento legacy `DeleteFull`).
   */
  async remove(numberIdentity: string): Promise<void> {
    const associate = await this.findByNumberIdentity(numberIdentity);
    await this.associates.delete({ id: associate.id });
  }

  async upsertContribution(
    numberIdentity: string,
    dto: Omit<UpsertContributionDto, 'numberIdentity'>,
  ): Promise<Contribution> {
    const associateId = await this.resolveId(numberIdentity);
    const existing = await this.contributions.findOne({ where: { associateId } });

    if (existing) {
      Object.assign(existing, dto);
      return this.contributions.save(existing);
    }

    const created = this.contributions.create({ associateId, ...dto });
    return this.contributions.save(created);
  }

  async getContribution(numberIdentity: string): Promise<Contribution> {
    const associateId = await this.resolveId(numberIdentity);
    const contribution = await this.contributions.findOne({ where: { associateId } });
    if (!contribution) throw new NotFoundException('No existen aportes registrados');
    return contribution;
  }
}
