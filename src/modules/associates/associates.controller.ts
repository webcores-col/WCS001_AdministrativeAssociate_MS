import { Body, Controller, Delete, Get, Param, Post, Put, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { AssociatesService } from './associates.service';
import { CreateAssociateDto } from './dto/create-associate.dto';
import { UpdateAssociateDto } from './dto/update-associate.dto';
import { UpsertContributionDto } from './dto/upsert-contribution.dto';

@ApiTags('associates')
@ApiBearerAuth()
@Controller('associates')
export class AssociatesController {
  constructor(private readonly associatesService: AssociatesService) {}

  @Post('add')
  @RequirePermissions('associates:write')
  async create(@Body() dto: CreateAssociateDto, @CurrentUser() user: AuthenticatedUser) {
    const associate = await this.associatesService.create(dto, user.username);
    return { message: 'Se registró el asociado correctamente', associate };
  }

  @Get('list')
  @RequirePermissions('associates:read')
  async listRecent() {
    return this.associatesService.listRecent();
  }

  @Get('list/full')
  @RequirePermissions('associates:read')
  async listFull(@Query() query: PaginationQueryDto, @Res({ passthrough: true }) res: Response) {
    const pagination =
      query.page !== undefined || query.limit !== undefined
        ? { page: query.page ?? 1, limit: query.limit ?? 50 }
        : undefined;
    const { data, total } = await this.associatesService.listFull(pagination);
    if (pagination) res.setHeader('X-Total-Count', String(total));
    return data;
  }

  @Get('list/:numberIdentity')
  @RequirePermissions('associates:read')
  async findOne(@Param('numberIdentity') numberIdentity: string) {
    return this.associatesService.findByNumberIdentity(numberIdentity);
  }

  @Put('list/:numberIdentity')
  @RequirePermissions('associates:write')
  async update(@Param('numberIdentity') numberIdentity: string, @Body() dto: UpdateAssociateDto) {
    const associate = await this.associatesService.update(numberIdentity, dto);
    return { message: 'Asociado actualizado correctamente', associate };
  }

  @Delete('remove/:numberIdentity')
  @RequirePermissions('associates:delete')
  async remove(@Param('numberIdentity') numberIdentity: string) {
    await this.associatesService.remove(numberIdentity);
    return { message: 'Se ha eliminado la información del asociado correctamente' };
  }

  @Post('contributions/add')
  @RequirePermissions('associates:write')
  async upsertContribution(@Body() dto: UpsertContributionDto) {
    const { numberIdentity, ...rest } = dto;
    const contribution = await this.associatesService.upsertContribution(numberIdentity, rest);
    return { message: 'Se han guardado los aportes del asociado correctamente', contribution };
  }

  @Get('contributions/list/:numberIdentity')
  @RequirePermissions('associates:read')
  async getContribution(@Param('numberIdentity') numberIdentity: string) {
    return this.associatesService.getContribution(numberIdentity);
  }
}
