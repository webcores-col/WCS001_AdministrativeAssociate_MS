import { Module } from '@nestjs/common';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AssociatesModule } from '../associates/associates.module';
import { AssociatesService } from '../associates/associates.service';
import { AssetsInformationController } from './assets-information.controller';
import { OneToManyInformationService } from './common/one-to-many-information.service';
import { OneToOneInformationService } from './common/one-to-one-information.service';
import { ConyugeInformationController } from './conyuge-information.controller';
import { CurrencyOperationsController } from './currency-operations.controller';
import { DependentsInformationController } from './dependents-information.controller';
import { EconomicActivityController } from './economic-activity.controller';
import { AssetInformation } from './entities/asset-information.entity';
import { ConyugeInformation } from './entities/conyuge-information.entity';
import { CurrencyOperation } from './entities/currency-operation.entity';
import { DependentInformation } from './entities/dependent-information.entity';
import { EconomicActivity } from './entities/economic-activity.entity';
import { ExpensesInformation } from './entities/expenses-information.entity';
import { IncomesInformation } from './entities/incomes-information.entity';
import { JobInformation } from './entities/job-information.entity';
import { LocationInformation } from './entities/location-information.entity';
import { PassiveInformation } from './entities/passive-information.entity';
import { PersonalInformation } from './entities/personal-information.entity';
import { ReferenceInformation } from './entities/reference-information.entity';
import { ExpensesInformationController } from './expenses-information.controller';
import { IncomesInformationController } from './incomes-information.controller';
import {
  ASSETS_SERVICE,
  CONYUGE_INFORMATION_SERVICE,
  CURRENCY_OPERATIONS_SERVICE,
  DEPENDENTS_SERVICE,
  ECONOMIC_ACTIVITY_SERVICE,
  EXPENSES_INFORMATION_SERVICE,
  INCOMES_INFORMATION_SERVICE,
  JOB_INFORMATION_SERVICE,
  LOCATION_INFORMATION_SERVICE,
  PASSIVES_SERVICE,
  PERSONAL_INFORMATION_SERVICE,
  REFERENCES_SERVICE,
} from './informations.tokens';
import { JobInformationController } from './job-information.controller';
import { LocationInformationController } from './location-information.controller';
import { PassivesInformationController } from './passives-information.controller';
import { PersonalInformationController } from './personal-information.controller';
import { ReferencesInformationController } from './references-information.controller';

const oneToOneEntities = [
  PersonalInformation,
  LocationInformation,
  JobInformation,
  EconomicActivity,
  ConyugeInformation,
  IncomesInformation,
  ExpensesInformation,
];

const oneToManyEntities = [
  DependentInformation,
  ReferenceInformation,
  CurrencyOperation,
  AssetInformation,
  PassiveInformation,
];

function oneToOneProvider(token: string, entity: new () => object, notFoundMessage: string) {
  return {
    provide: token,
    inject: [getRepositoryToken(entity), AssociatesService],
    useFactory: (repo: Repository<any>, associatesService: AssociatesService) =>
      new OneToOneInformationService(repo, associatesService, notFoundMessage),
  };
}

function oneToManyProvider(token: string, entity: new () => object) {
  return {
    provide: token,
    inject: [getRepositoryToken(entity), AssociatesService],
    useFactory: (repo: Repository<any>, associatesService: AssociatesService) =>
      new OneToManyInformationService(repo, associatesService),
  };
}

@Module({
  imports: [
    TypeOrmModule.forFeature([...oneToOneEntities, ...oneToManyEntities]),
    AssociatesModule,
  ],
  controllers: [
    PersonalInformationController,
    LocationInformationController,
    JobInformationController,
    EconomicActivityController,
    ConyugeInformationController,
    IncomesInformationController,
    ExpensesInformationController,
    DependentsInformationController,
    ReferencesInformationController,
    CurrencyOperationsController,
    AssetsInformationController,
    PassivesInformationController,
  ],
  providers: [
    oneToOneProvider(
      PERSONAL_INFORMATION_SERVICE,
      PersonalInformation,
      'No se encontraron datos personales para este asociado',
    ),
    oneToOneProvider(
      LOCATION_INFORMATION_SERVICE,
      LocationInformation,
      'No se encontraron datos de ubicación para este asociado',
    ),
    oneToOneProvider(
      JOB_INFORMATION_SERVICE,
      JobInformation,
      'No se encontraron datos laborales para este asociado',
    ),
    oneToOneProvider(
      ECONOMIC_ACTIVITY_SERVICE,
      EconomicActivity,
      'No se encontró información de actividad económica para este asociado',
    ),
    oneToOneProvider(
      CONYUGE_INFORMATION_SERVICE,
      ConyugeInformation,
      'No se encontró información del cónyuge para este asociado',
    ),
    oneToOneProvider(
      INCOMES_INFORMATION_SERVICE,
      IncomesInformation,
      'No se encontraron ingresos registrados para este asociado',
    ),
    oneToOneProvider(
      EXPENSES_INFORMATION_SERVICE,
      ExpensesInformation,
      'No se encontraron egresos registrados para este asociado',
    ),
    oneToManyProvider(DEPENDENTS_SERVICE, DependentInformation),
    oneToManyProvider(REFERENCES_SERVICE, ReferenceInformation),
    oneToManyProvider(CURRENCY_OPERATIONS_SERVICE, CurrencyOperation),
    oneToManyProvider(ASSETS_SERVICE, AssetInformation),
    oneToManyProvider(PASSIVES_SERVICE, PassiveInformation),
  ],
})
export class InformationsModule {}
