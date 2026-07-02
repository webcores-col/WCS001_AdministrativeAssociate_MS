import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { CreateNoteDto } from './dto/create-note.dto';
import { NotesService } from './notes.service';

@ApiTags('notes')
@ApiBearerAuth()
@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Post('add')
  @RequirePermissions('notes:write')
  async create(@Body() dto: CreateNoteDto) {
    const note = await this.notesService.create(dto);
    return { message: 'Pagaré registrado correctamente', note };
  }

  @Get('list')
  @RequirePermissions('notes:read')
  async listAll() {
    return this.notesService.listAll();
  }

  @Get('list/:numberIdentity')
  @RequirePermissions('notes:read')
  async listByAssociate(@Param('numberIdentity') numberIdentity: string) {
    return this.notesService.listByAssociate(numberIdentity);
  }

  @Get('list/detail/:noteId')
  @RequirePermissions('notes:read')
  async findById(@Param('noteId', ParseIntPipe) noteId: number) {
    return this.notesService.findById(noteId);
  }

  @Delete('list/:noteId')
  @RequirePermissions('notes:delete')
  async remove(@Param('noteId', ParseIntPipe) noteId: number) {
    await this.notesService.remove(noteId);
    return { message: 'Pagaré eliminado correctamente' };
  }
}
