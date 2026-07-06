import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Associate } from '../associates/entities/associate.entity';
import { CatalogsModule } from '../catalogs/catalogs.module';
import {
  Business,
  CivilStatus,
  Department,
  EducationLevel,
  EthnicGroup,
  Headquarters,
  Location,
  TypeContract,
  TypeHousing,
  TypeJob,
  TypeOccupation,
  TypeProfession,
  TypeRole,
  TypeStrata,
} from '../catalogs/entities/catalogs.entity';
import { AssetInformation } from '../informations/entities/asset-information.entity';
import { Contribution } from '../informations/entities/contribution.entity';
import { ConyugeInformation } from '../informations/entities/conyuge-information.entity';
import { CurrencyOperation } from '../informations/entities/currency-operation.entity';
import { DependentInformation } from '../informations/entities/dependent-information.entity';
import { EconomicActivity } from '../informations/entities/economic-activity.entity';
import { ExpensesInformation } from '../informations/entities/expenses-information.entity';
import { IncomesInformation } from '../informations/entities/incomes-information.entity';
import { JobInformation } from '../informations/entities/job-information.entity';
import { LocationInformation } from '../informations/entities/location-information.entity';
import { PassiveInformation } from '../informations/entities/passive-information.entity';
import { PersonalInformation } from '../informations/entities/personal-information.entity';
import { ReferenceInformation } from '../informations/entities/reference-information.entity';
import { User } from '../users/entities/user.entity';
import { AssociateReportService } from './associate-report.service';
import { PdfRendererService } from './pdf-renderer.service';
import { ReportStorageService } from './report-storage.service';
import { ReportsController } from './reports.controller';

@Module({
  imports: [
    CatalogsModule,
    TypeOrmModule.forFeature([
      Associate,
      User,
      Contribution,
      PersonalInformation,
      LocationInformation,
      EconomicActivity,
      JobInformation,
      ConyugeInformation,
      ReferenceInformation,
      DependentInformation,
      IncomesInformation,
      ExpensesInformation,
      AssetInformation,
      PassiveInformation,
      CurrencyOperation,
      Department,
      Location,
      CivilStatus,
      EthnicGroup,
      EducationLevel,
      TypeProfession,
      TypeStrata,
      TypeHousing,
      TypeContract,
      Business,
      TypeJob,
      TypeRole,
      Headquarters,
      TypeOccupation,
    ]),
  ],
  controllers: [ReportsController],
  providers: [AssociateReportService, PdfRendererService, ReportStorageService],
})
export class ReportsModule {}
