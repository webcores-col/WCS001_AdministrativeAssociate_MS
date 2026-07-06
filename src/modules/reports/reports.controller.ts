import { Body, Controller, Header, Logger, Param, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AssociateReportService } from './associate-report.service';
import { GenerateDocumentDto } from './dto/generate-document.dto';
import { PdfRendererService } from './pdf-renderer.service';
import { ReportStorageService } from './report-storage.service';

@ApiTags('reports')
@ApiBearerAuth()
@Controller('associates')
export class ReportsController {
  private readonly logger = new Logger(ReportsController.name);

  constructor(
    private readonly reportService: AssociateReportService,
    private readonly pdfRenderer: PdfRendererService,
    private readonly reportStorage: ReportStorageService,
  ) {}

  @Post(':numberIdentity/generate-document')
  @RequirePermissions('reports:generate')
  @Header('Content-Type', 'application/pdf')
  @Header('Content-Disposition', 'attachment;filename=format-000.pdf')
  async generateDocument(
    @Param('numberIdentity') numberIdentity: string,
    @Body() dto: GenerateDocumentDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const data = await this.reportService.buildDocumentData(numberIdentity, {
      typeFormat: dto.typeFormat,
      location: dto.location,
      dateCreated: dto.updateDate,
      timeCreated: dto.updateTime,
    });
    const pdf = await this.pdfRenderer.renderAffiliationPdf(data);
    res.end(pdf);

    // Respaldo best-effort en Supabase Storage: no bloquea ni puede romper
    // la respuesta al cliente, que ya se envió arriba.
    this.reportStorage
      .storeCopy(numberIdentity, pdf)
      .catch((err: Error) =>
        this.logger.error(`Fallo inesperado guardando copia del reporte: ${err.message}`),
      );
  }
}
