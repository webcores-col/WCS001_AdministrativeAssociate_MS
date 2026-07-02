import { Module } from '@nestjs/common';
import { ExportDataController } from './export-data.controller';
import { ExportDataService } from './export-data.service';

@Module({
  controllers: [ExportDataController],
  providers: [ExportDataService],
})
export class ExportDataModule {}
