import { Body, Controller, Delete, Get, Inject, Param, Post, Type } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { UpsertCatalogDto } from '../dto/upsert-catalog.dto';
import { CatalogService } from './catalog.service';

/**
 * Genera una clase controller CRUD para un catálogo dado. Evita repetir
 * el mismo boilerplate ~18 veces (uno por tabla maestra "otrs" del legacy).
 */
export function createCatalogController(routePath: string, serviceToken: string): Type<unknown> {
  @ApiTags('catalogs')
  @ApiBearerAuth()
  @Controller(`catalogs/${routePath}`)
  class CatalogController {
    constructor(@Inject(serviceToken) private readonly service: CatalogService<any>) {}

    @Get('list')
    @RequirePermissions('catalogs:read')
    async list() {
      return this.service.list();
    }

    @Get('list/:code')
    @RequirePermissions('catalogs:read')
    async get(@Param('code') code: string) {
      return this.service.get(code);
    }

    @Post('add')
    @RequirePermissions('catalogs:write')
    async create(@Body() dto: UpsertCatalogDto) {
      const created = await this.service.create(dto.code, dto.label);
      return { message: 'Registro de catálogo creado correctamente', data: created };
    }

    @Delete('remove/:code')
    @RequirePermissions('catalogs:write')
    async remove(@Param('code') code: string) {
      await this.service.remove(code);
      return { message: 'Registro de catálogo eliminado correctamente' };
    }
  }

  Object.defineProperty(CatalogController, 'name', {
    value: `Catalog_${routePath.replace(/[^a-zA-Z0-9]/g, '_')}_Controller`,
  });

  return CatalogController;
}
