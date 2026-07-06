import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, QueryFailedError, Repository } from 'typeorm';
import { AssociatesService } from '../associates/associates.service';
import { CreateNoteDto } from './dto/create-note.dto';
import { Note } from './entities/note.entity';

const PG_UNIQUE_VIOLATION = '23505';
const DUPLICATE_NOTE_MESSAGE = 'Ya existe un pagaré registrado con esta información';

@Injectable()
export class NotesService {
  constructor(
    @InjectRepository(Note) private readonly notes: Repository<Note>,
    private readonly associatesService: AssociatesService,
  ) {}

  async create(dto: CreateNoteDto): Promise<Note> {
    const associateId = await this.associatesService.resolveId(dto.numberIdentity);
    const codeudor1Id = dto.codeudor1
      ? await this.associatesService.resolveId(dto.codeudor1)
      : null;
    const codeudor2Id = dto.codeudor2
      ? await this.associatesService.resolveId(dto.codeudor2)
      : null;

    const duplicate = await this.notes.findOne({
      where: {
        associateId,
        typeNote: dto.typeNote,
        codeudor1Id: codeudor1Id ?? IsNull(),
        codeudor2Id: codeudor2Id ?? IsNull(),
      },
    });
    if (duplicate) {
      throw new ConflictException(DUPLICATE_NOTE_MESSAGE);
    }

    const note = this.notes.create({
      associateId,
      typeNote: dto.typeNote,
      codeudor1Id,
      codeudor2Id,
    });
    try {
      return await this.notes.save(note);
    } catch (err) {
      // Cierra la ventana entre el check de arriba y el save (dos requests
      // concurrentes): el unique index de BD es la fuente de verdad final.
      const code = (err as QueryFailedError & { driverError?: { code?: string } }).driverError
        ?.code;
      if (err instanceof QueryFailedError && code === PG_UNIQUE_VIOLATION) {
        throw new ConflictException(DUPLICATE_NOTE_MESSAGE);
      }
      throw err;
    }
  }

  /**
   * Sin `pagination`, conserva el comportamiento actual (todas las filas,
   * sin total). Con `pagination`, aplica skip/take y devuelve el total para
   * que el controlador lo exponga en el header X-Total-Count.
   */
  async listAll(pagination?: { page: number; limit: number }): Promise<{
    data: Note[];
    total?: number;
  }> {
    const baseOptions = {
      relations: ['associate', 'typeNoteRef', 'codeudor1', 'codeudor2'],
      order: { createdAt: 'DESC' as const },
    };
    if (!pagination) {
      const data = await this.notes.find(baseOptions);
      return { data };
    }
    const [data, total] = await this.notes.findAndCount({
      ...baseOptions,
      skip: (pagination.page - 1) * pagination.limit,
      take: pagination.limit,
    });
    return { data, total };
  }

  async listByAssociate(numberIdentity: string): Promise<Note[]> {
    const associateId = await this.associatesService.resolveId(numberIdentity);
    return this.notes.find({
      where: { associateId },
      relations: ['typeNoteRef', 'codeudor1', 'codeudor2'],
      order: { createdAt: 'DESC' },
    });
  }

  async findById(id: number): Promise<Note> {
    const note = await this.notes.findOne({
      where: { id },
      relations: ['associate', 'typeNoteRef', 'codeudor1', 'codeudor2'],
    });
    if (!note) throw new NotFoundException('No existe un pagaré con el ID especificado');
    return note;
  }

  async remove(id: number): Promise<void> {
    const result = await this.notes.delete({ id });
    if (!result.affected) {
      throw new NotFoundException('No existe un pagaré con el ID especificado');
    }
  }
}
