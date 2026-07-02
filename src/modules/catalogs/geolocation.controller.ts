import { Controller, Get, Param } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Repository } from 'typeorm';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { Department, Location } from './entities/catalogs.entity';

/**
 * Departamentos y municipios son de solo lectura desde la API (se
 * mantienen vía seed/ETL, como en el backend legacy).
 */
@ApiTags('catalogs')
@ApiBearerAuth()
@Controller('catalogs/geolocations')
export class GeolocationController {
  constructor(
    @InjectRepository(Department) private readonly departments: Repository<Department>,
    @InjectRepository(Location) private readonly locations: Repository<Location>,
  ) {}

  @Get('departments/list')
  @RequirePermissions('catalogs:read')
  async listDepartments() {
    return this.departments.find({ order: { name: 'ASC' } });
  }

  @Get('departments/list/:code')
  @RequirePermissions('catalogs:read')
  async getDepartment(@Param('code') code: string) {
    return this.departments.findOne({ where: { code } });
  }

  @Get('locations/list/department/:codeDepartment')
  @RequirePermissions('catalogs:read')
  async listLocationsByDepartment(@Param('codeDepartment') codeDepartment: string) {
    return this.locations.find({ where: { codeDepartment }, order: { name: 'ASC' } });
  }
}
