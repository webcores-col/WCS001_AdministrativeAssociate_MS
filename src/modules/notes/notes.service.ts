import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { AssociatesService } from '../associates/associates.service';
import { CreateNoteDto } from './dto/create-note.dto';
import { Note } from './entities/note.entity';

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
      throw new ConflictException('Ya existe un pagaré registrado con esta información');
    }

    const note = this.notes.create({
      associateId,
      typeNote: dto.typeNote,
      codeudor1Id,
      codeudor2Id,
    });
    return this.notes.save(note);
  }

  async listAll(): Promise<Note[]> {
    return this.notes.find({
      relations: ['associate', 'typeNoteRef', 'codeudor1', 'codeudor2'],
      order: { createdAt: 'DESC' },
    });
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
