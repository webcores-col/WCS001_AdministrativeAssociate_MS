import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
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
  async listAll(@Query() query: PaginationQueryDto, @Res({ passthrough: true }) res: Response) {
    const pagination =
      query.page !== undefined || query.limit !== undefined
        ? { page: query.page ?? 1, limit: query.limit ?? 50 }
        : undefined;
    const { data, total } = await this.notesService.listAll(pagination);
    if (pagination) res.setHeader('X-Total-Count', String(total));
    return data;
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
