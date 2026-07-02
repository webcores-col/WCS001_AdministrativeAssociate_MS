import { ConflictException, NotFoundException } from '@nestjs/common';
import { ObjectLiteral, Repository } from 'typeorm';

export type CatalogRow = ObjectLiteral & { code: string | number };

/**
 * Servicio CRUD genérico para catálogos maestros ("otrs" en el legacy):
 * code + name|concept. `labelField` indica cuál de las dos columnas usar.
 */
export class CatalogService<T extends CatalogRow> {
  constructor(
    private readonly repository: Repository<T>,
    private readonly labelField: 'name' | 'concept',
    private readonly codeIsNumeric: boolean,
  ) {}

  private castCode(code: string): string | number {
    return this.codeIsNumeric ? Number(code) : code;
  }

  async list(): Promise<T[]> {
    return this.repository.find();
  }

  async get(code: string): Promise<T> {
    const found = await this.repository.findOne({
      where: { code: this.castCode(code) } as unknown as Parameters<
        typeof this.repository.findOne
      >[0]['where'],
    });
    if (!found) throw new NotFoundException('No existe el registro de catálogo especificado');
    return found;
  }

  async create(code: string, label: string): Promise<T> {
    const castedCode = this.castCode(code);
    const existing = await this.repository.findOne({
      where: { code: castedCode } as unknown as Parameters<
        typeof this.repository.findOne
      >[0]['where'],
    });
    if (existing) throw new ConflictException('Ya existe un registro con este código');

    const entity = this.repository.create({
      code: castedCode,
      [this.labelField]: label,
    } as unknown as T);
    return this.repository.save(entity);
  }

  async remove(code: string): Promise<void> {
    const result = await this.repository.delete({
      code: this.castCode(code),
    } as unknown as Parameters<typeof this.repository.delete>[0]);
    if (!result.affected) {
      throw new NotFoundException('No existe el registro de catálogo especificado');
    }
  }
}
