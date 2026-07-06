import { NotFoundException } from '@nestjs/common';
import { ObjectLiteral, Repository } from 'typeorm';
import { AssociatesService } from '../../associates/associates.service';

/**
 * Base genérica para las secciones 1:1 del expediente del asociado
 * (personal, ubicación, laboral, actividad económica, cónyuge, ingresos,
 * egresos). Replica el patrón CreateOrUpdate de los controladores legacy.
 */
export class OneToOneInformationService<
  T extends ObjectLiteral & { associateId: number; createdBy: string },
> {
  constructor(
    private readonly repository: Repository<T>,
    private readonly associatesService: AssociatesService,
    private readonly notFoundMessage: string,
  ) {}

  async upsert(numberIdentity: string, createdBy: string, payload: Partial<T>): Promise<T> {
    const associateId = await this.associatesService.resolveId(numberIdentity);

    return this.repository.manager.transaction(async (manager) => {
      const repo = manager.getRepository<T>(this.repository.target);
      const existing = await repo.findOne({
        where: { associateId } as unknown as Parameters<typeof repo.findOne>[0]['where'],
      });

      if (existing) {
        Object.assign(existing, payload);
        const saved = await repo.save(existing);
        await this.associatesService.touchUpdateData(associateId, manager);
        return saved;
      }

      const created = repo.create({
        ...payload,
        associateId,
        createdBy,
      } as unknown as T);
      const saved = await repo.save(created);
      await this.associatesService.touchUpdateData(associateId, manager);
      return saved;
    });
  }

  async get(numberIdentity: string): Promise<T> {
    const associateId = await this.associatesService.resolveId(numberIdentity);
    const found = await this.repository.findOne({
      where: { associateId } as unknown as Parameters<typeof this.repository.findOne>[0]['where'],
    });
    if (!found) throw new NotFoundException(this.notFoundMessage);
    return found;
  }
}
