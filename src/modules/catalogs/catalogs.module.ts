import { Module, Type } from '@nestjs/common';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CatalogCacheService } from './common/catalog-cache.service';
import { CatalogService } from './common/catalog.service';
import { createCatalogController } from './common/create-catalog-controller';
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
  TypeIdentity,
  TypeJob,
  TypeNote,
  TypeOccupation,
  TypeProfession,
  TypeReference,
  TypeRole,
  TypeStatus,
  TypeStrata,
} from './entities/catalogs.entity';
import { GeolocationController } from './geolocation.controller';

interface CatalogDefinition {
  routePath: string;
  entity: new () => object;
  labelField: 'name' | 'concept';
  codeIsNumeric: boolean;
}

const CATALOGS: CatalogDefinition[] = [
  { routePath: 'types-identities', entity: TypeIdentity, labelField: 'name', codeIsNumeric: false },
  { routePath: 'types-notes', entity: TypeNote, labelField: 'name', codeIsNumeric: false },
  { routePath: 'types-status', entity: TypeStatus, labelField: 'concept', codeIsNumeric: false },
  { routePath: 'business', entity: Business, labelField: 'concept', codeIsNumeric: true },
  { routePath: 'civil-status', entity: CivilStatus, labelField: 'concept', codeIsNumeric: false },
  {
    routePath: 'education-levels',
    entity: EducationLevel,
    labelField: 'concept',
    codeIsNumeric: false,
  },
  { routePath: 'ethnic-groups', entity: EthnicGroup, labelField: 'concept', codeIsNumeric: false },
  { routePath: 'headquarters', entity: Headquarters, labelField: 'concept', codeIsNumeric: true },
  {
    routePath: 'types-contract',
    entity: TypeContract,
    labelField: 'concept',
    codeIsNumeric: false,
  },
  { routePath: 'types-housing', entity: TypeHousing, labelField: 'concept', codeIsNumeric: false },
  { routePath: 'types-job', entity: TypeJob, labelField: 'concept', codeIsNumeric: true },
  {
    routePath: 'types-occupation',
    entity: TypeOccupation,
    labelField: 'concept',
    codeIsNumeric: false,
  },
  {
    routePath: 'types-profession',
    entity: TypeProfession,
    labelField: 'concept',
    codeIsNumeric: true,
  },
  {
    routePath: 'types-reference',
    entity: TypeReference,
    labelField: 'concept',
    codeIsNumeric: false,
  },
  { routePath: 'types-role', entity: TypeRole, labelField: 'concept', codeIsNumeric: false },
  { routePath: 'types-strata', entity: TypeStrata, labelField: 'concept', codeIsNumeric: true },
];

const catalogControllers: Type<unknown>[] = CATALOGS.map((c) =>
  createCatalogController(c.routePath, serviceTokenFor(c.routePath)),
);

const catalogProviders = CATALOGS.map((c) => ({
  provide: serviceTokenFor(c.routePath),
  inject: [getRepositoryToken(c.entity), CatalogCacheService],
  useFactory: (repo: Repository<any>, cache: CatalogCacheService) =>
    new CatalogService(repo, c.labelField, c.codeIsNumeric, cache),
}));

function serviceTokenFor(routePath: string): string {
  return `CATALOG_SERVICE_${routePath}`;
}

@Module({
  imports: [TypeOrmModule.forFeature([...CATALOGS.map((c) => c.entity), Department, Location])],
  controllers: [...catalogControllers, GeolocationController],
  providers: [CatalogCacheService, ...catalogProviders],
  exports: [CatalogCacheService],
})
export class CatalogsModule {}
