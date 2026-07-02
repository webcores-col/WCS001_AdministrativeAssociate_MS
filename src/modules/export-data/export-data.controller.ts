import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { ExportDataService } from './export-data.service';
import { LocationDataQueryDto } from './dto/location-data-query.dto';

@ApiTags('export-data')
@ApiBearerAuth()
@Controller('export-data')
export class ExportDataController {
  constructor(private readonly exportDataService: ExportDataService) {}

  @Get('main-data')
  @RequirePermissions('export-data:read')
  async mainData() {
    const dataset = await this.exportDataService.getMainData();
    return { message: 'Datos principales consultados correctamente', dataset };
  }

  @Get('supplementary-data')
  @RequirePermissions('export-data:read')
  async supplementaryData() {
    const dataset = await this.exportDataService.getSupplementaryData();
    return { message: 'Datos complementarios consultados correctamente', dataset };
  }

  @Post('location-data')
  @RequirePermissions('export-data:read')
  async locationData(@Body() dto: LocationDataQueryDto) {
    const dataset = await this.exportDataService.getLocationData(dto.paramsDate);
    if (dataset.length === 0) {
      return { message: 'No existen datos de ubicación referenciados desde esa fecha', dataset };
    }
    return { message: 'Datos de ubicación consultados correctamente', dataset };
  }

  @Get('date-report')
  @RequirePermissions('export-data:read')
  async dateReport() {
    const dateReport = await this.exportDataService.getDateReport();
    return { message: 'Fecha del último reporte consultada correctamente', dateReport };
  }
}
