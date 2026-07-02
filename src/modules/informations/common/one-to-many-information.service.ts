import { NotFoundException } from '@nestjs/common';
import { ObjectLiteral, Repository } from 'typeorm';
import { AssociatesService } from '../../associates/associates.service';

/**
 * Base genérica para las secciones 1:N del expediente del asociado
 * (dependientes, referencias, operaciones en divisa, activos, pasivos).
 */
export class OneToManyInformationService<
  T extends ObjectLiteral & { id: number; associateId: number; createdBy: string },
> {
  constructor(
    private readonly repository: Repository<T>,
    private readonly associatesService: AssociatesService,
  ) {}

  async list(numberIdentity: string): Promise<T[]> {
    const associateId = await this.associatesService.resolveId(numberIdentity);
    return this.repository.find({
      where: { associateId } as unknown as Parameters<typeof this.repository.findOne>[0]['where'],
    });
  }

  async add(numberIdentity: string, createdBy: string, payload: Partial<T>): Promise<T> {
    const associateId = await this.associatesService.resolveId(numberIdentity);
    const created = this.repository.create({
      ...payload,
      associateId,
      createdBy,
    } as unknown as T);
    const saved = await this.repository.save(created);
    await this.associatesService.touchUpdateData(associateId);
    return saved;
  }

  async remove(numberIdentity: string, itemId: number): Promise<void> {
    const associateId = await this.associatesService.resolveId(numberIdentity);
    const result = await this.repository.delete({
      id: itemId,
      associateId,
    } as unknown as Parameters<typeof this.repository.delete>[0]);
    if (!result.affected) {
      throw new NotFoundException('No se encontró el registro para este asociado');
    }
    await this.associatesService.touchUpdateData(associateId);
  }
}
