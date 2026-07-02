import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Associate } from '../associates/entities/associate.entity';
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

export interface AffiliationDocumentOptions {
  typeFormat?: string;
  location?: string;
  dateCreated?: string;
  timeCreated?: string;
}

/**
 * Carga el expediente completo de un asociado y arma el modelo de datos
 * que consume la plantilla format.hbs (FORMATO VERSION 3), replicando
 * exactamente los nombres de campo del backend legacy para no tocar el HTML.
 */
@Injectable()
export class AssociateReportService {
  constructor(
    @InjectRepository(Associate) private readonly associates: Repository<Associate>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Contribution) private readonly contributions: Repository<Contribution>,
    @InjectRepository(PersonalInformation)
    private readonly personalInformations: Repository<PersonalInformation>,
    @InjectRepository(LocationInformation)
    private readonly locationInformations: Repository<LocationInformation>,
    @InjectRepository(EconomicActivity)
    private readonly economicActivities: Repository<EconomicActivity>,
    @InjectRepository(JobInformation) private readonly jobInformations: Repository<JobInformation>,
    @InjectRepository(ConyugeInformation)
    private readonly conyugeInformations: Repository<ConyugeInformation>,
    @InjectRepository(ReferenceInformation)
    private readonly referencesInformations: Repository<ReferenceInformation>,
    @InjectRepository(DependentInformation)
    private readonly dependentsInformations: Repository<DependentInformation>,
    @InjectRepository(IncomesInformation)
    private readonly incomesInformations: Repository<IncomesInformation>,
    @InjectRepository(ExpensesInformation)
    private readonly expensesInformations: Repository<ExpensesInformation>,
    @InjectRepository(AssetInformation)
    private readonly assetsInformations: Repository<AssetInformation>,
    @InjectRepository(PassiveInformation)
    private readonly passivesInformations: Repository<PassiveInformation>,
    @InjectRepository(CurrencyOperation)
    private readonly currencyOperations: Repository<CurrencyOperation>,
    @InjectRepository(Department) private readonly departments: Repository<Department>,
    @InjectRepository(Location) private readonly locations: Repository<Location>,
    @InjectRepository(CivilStatus) private readonly civilStatuses: Repository<CivilStatus>,
    @InjectRepository(EthnicGroup) private readonly ethnicGroups: Repository<EthnicGroup>,
    @InjectRepository(EducationLevel) private readonly educationLevels: Repository<EducationLevel>,
    @InjectRepository(TypeProfession) private readonly typeProfessions: Repository<TypeProfession>,
    @InjectRepository(TypeStrata) private readonly typeStratas: Repository<TypeStrata>,
    @InjectRepository(TypeHousing) private readonly typeHousings: Repository<TypeHousing>,
    @InjectRepository(TypeContract) private readonly typeContracts: Repository<TypeContract>,
    @InjectRepository(Business) private readonly businesses: Repository<Business>,
    @InjectRepository(TypeJob) private readonly typeJobs: Repository<TypeJob>,
    @InjectRepository(TypeRole) private readonly typeRoles: Repository<TypeRole>,
    @InjectRepository(Headquarters) private readonly headquartersRepo: Repository<Headquarters>,
    @InjectRepository(TypeOccupation) private readonly typeOccupations: Repository<TypeOccupation>,
  ) {}

  async buildDocumentData(
    numberIdentity: string,
    options: AffiliationDocumentOptions,
  ): Promise<Record<string, unknown>> {
    const associate = await this.associates.findOne({ where: { numberIdentity } });
    if (!associate) throw new NotFoundException('No existe un asociado con el ID especificado');

    const createdByUser = associate.createdBy
      ? await this.users.findOne({ where: { username: associate.createdBy } })
      : null;

    const [
      contribution,
      personal,
      location,
      economicActivity,
      job,
      conyuge,
      referencesAll,
      dependents,
      incomes,
      expenses,
      assets,
      passives,
      currencies,
    ] = await Promise.all([
      this.contributions.findOne({ where: { associateId: associate.id } }),
      this.personalInformations.findOne({ where: { associateId: associate.id } }),
      this.locationInformations.findOne({ where: { associateId: associate.id } }),
      this.economicActivities.findOne({ where: { associateId: associate.id } }),
      this.jobInformations.findOne({ where: { associateId: associate.id } }),
      this.conyugeInformations.findOne({ where: { associateId: associate.id } }),
      this.referencesInformations.find({ where: { associateId: associate.id } }),
      this.dependentsInformations.find({ where: { associateId: associate.id } }),
      this.incomesInformations.findOne({ where: { associateId: associate.id } }),
      this.expensesInformations.findOne({ where: { associateId: associate.id } }),
      this.assetsInformations.find({ where: { associateId: associate.id } }),
      this.passivesInformations.find({ where: { associateId: associate.id } }),
      this.currencyOperations.find({ where: { associateId: associate.id } }),
    ]);

    const departmentName = (code: string | null) =>
      this.lookupLabel(this.departments, code, 'name');
    const locationName = (code: string | null) => this.lookupLabel(this.locations, code, 'name');
    const civilStatusLabel = (code: string | null) =>
      this.lookupLabel(this.civilStatuses, code, 'concept');
    const ethnicGroupLabel = (code: string | null) =>
      this.lookupLabel(this.ethnicGroups, code, 'concept');
    const educationLevelLabel = (code: string | null) =>
      this.lookupLabel(this.educationLevels, code, 'concept');
    const professionLabel = (code: number | null) =>
      this.lookupLabel(this.typeProfessions, code, 'concept');
    const strataLabel = (code: number | null) =>
      this.lookupLabel(this.typeStratas, code, 'concept');
    const housingLabel = (code: string | null) =>
      this.lookupLabel(this.typeHousings, code, 'concept');
    const contractLabel = (code: string | null) =>
      this.lookupLabel(this.typeContracts, code, 'concept');
    const businessLabel = (code: number | null) =>
      this.lookupLabel(this.businesses, code, 'concept');
    const jobTitleLabel = (code: number | null) => this.lookupLabel(this.typeJobs, code, 'concept');
    const roleLabel = (code: string | null) => this.lookupLabel(this.typeRoles, code, 'concept');
    const headquartersLabel = (code: number | null) =>
      this.lookupLabel(this.headquartersRepo, code, 'concept');
    const occupationLabel = (code: string | null) =>
      this.lookupLabel(this.typeOccupations, code, 'concept');

    const [
      personalExpeditionCity,
      personalExpeditionDepartment,
      personalBirthCity,
      personalBirthDepartment,
      personalCivilStatu,
      personalEthnicGroup,
      personalEducationLevel,
      personalProfession,
      personalStrata,
    ] = personal
      ? await Promise.all([
          locationName(personal.dExpeditionCity),
          departmentName(personal.dExpeditionDepartment),
          locationName(personal.cityBirth),
          departmentName(personal.departmentBirth),
          civilStatusLabel(personal.civilStatu),
          ethnicGroupLabel(personal.ethnicGroup),
          educationLevelLabel(personal.educationLevel),
          professionLabel(personal.profession),
          strataLabel(personal.socioeconomic),
        ])
      : [null, null, null, null, null, null, null, null, null];

    const [
      locationCity,
      locationDepartment,
      locationCityWork,
      locationDepartmentWork,
      locationHousing,
    ] = location
      ? await Promise.all([
          locationName(location.city),
          departmentName(location.department),
          locationName(location.cityWork),
          departmentName(location.departmentWork),
          housingLabel(location.typeHousing),
        ])
      : [null, null, null, null, null];

    const economicActivityOccupation = economicActivity
      ? await occupationLabel(economicActivity.occupation)
      : null;

    const [jobContract, jobBusiness, jobCity, jobDepartment, jobTitle, jobRole, jobHeadquarters] =
      job
        ? await Promise.all([
            contractLabel(job.typeContract),
            businessLabel(job.businessName),
            locationName(job.city),
            departmentName(job.department),
            jobTitleLabel(job.jobTitle),
            roleLabel(job.jobRole),
            headquartersLabel(job.campus),
          ])
        : [null, null, null, null, null, null, null];

    const [
      conyugeExpeditionCity,
      conyugeExpeditionDepartment,
      conyugeCity,
      conyugeDepartment,
      conyugeOccupation,
      conyugeContract,
    ] = conyuge
      ? await Promise.all([
          locationName(conyuge.dExpeditionCity),
          departmentName(conyuge.dExpeditionDepartment),
          locationName(conyuge.city),
          departmentName(conyuge.department),
          occupationLabel(conyuge.occupation),
          contractLabel(conyuge.typeContract),
        ])
      : [null, null, null, null, null, null];

    const referencesFamily = await this.mapReferences(
      referencesAll.filter((r) => r.typeReference === 'F'),
    );
    const referencesPersonal = await this.mapReferences(
      referencesAll.filter((r) => r.typeReference === 'P'),
    );

    return {
      typeFormat: options.typeFormat ?? '',
      location: options.location ?? '',
      dateCreated: options.dateCreated ?? '',
      timeCreated: options.timeCreated ?? '',
      associate: {
        names: associate.names,
        number_identity: associate.numberIdentity,
        surname_1: associate.surname1,
        surname_2: associate.surname2,
        type_identity: associate.typeIdentity,
        onUser: createdByUser
          ? {
              names: createdByUser.names,
              surnames: createdByUser.surnames,
            }
          : null,
      },
      contributions: contribution
        ? {
            ordinary_contribution: Number(contribution.ordinaryContribution),
            admission_fee: Number(contribution.admissionFee),
          }
        : { ordinary_contribution: 0, admission_fee: 0 },
      personalInformations: personal
        ? {
            d_expedition_date: personal.dExpeditionDate,
            birth_date: personal.birthDate,
            country_birth: personal.countryBirth,
            gender: personal.gender,
            head_family: personal.headFamily,
            dependents: personal.dependents,
            modelPersonalExpeditionCity: { name: personalExpeditionCity },
            modelPersonalExpeditionDepartment: { name: personalExpeditionDepartment },
            modelPersonalBirthCity: { name: personalBirthCity },
            modelPersonalBirthDepartment: { name: personalBirthDepartment },
            civilStatu: { concept: personalCivilStatu },
            modelEthnicGroup: { concept: personalEthnicGroup },
            modelEducationLevel: { concept: personalEducationLevel },
            modelTypesProfession: { concept: personalProfession },
            modelTypesStrata: { concept: personalStrata },
          }
        : null,
      locationInformations: location
        ? {
            residence_adress: location.residenceAdress,
            country: location.country,
            number_phone: location.numberPhone,
            number_tel: location.numberTel,
            email: location.email,
            adress_work: location.adressWork,
            country_work: location.countryWork,
            modelLocationCity: { name: locationCity },
            modelLocationDepartment: { name: locationDepartment },
            modelLocationCityWork: { name: locationCityWork },
            modelLocationDepartmentWork: { name: locationDepartmentWork },
            modelTypeHousing: { concept: locationHousing },
          }
        : null,
      economicActivity: economicActivity
        ? {
            activity_primary: economicActivity.activityPrimary,
            activity_secondary: economicActivity.activitySecondary,
            declare_income: economicActivity.declareIncome,
            modelTypeOccupation: { concept: economicActivityOccupation },
          }
        : null,
      jobInformations: job
        ? {
            adress: job.adress,
            bonding_date: job.bondingDate,
            phone: job.phone,
            job_email: job.jobEmail,
            job_group: job.jobGroup,
            modelTypeContract: { concept: jobContract },
            modelBusiness: { concept: jobBusiness },
            modelJobCity: { name: jobCity },
            modelJobDepartment: { name: jobDepartment },
            modelTypeJob: { concept: jobTitle },
            modelTypeRole: { concept: jobRole },
            modelHeadquarters: { concept: jobHeadquarters },
          }
        : null,
      conyugeInformations: conyuge
        ? {
            names: conyuge.names,
            type_identity: conyuge.typeIdentity,
            number_identity: conyuge.numberIdentity,
            d_expedition_date: conyuge.dExpeditionDate,
            birth_date: conyuge.birthDate,
            residence_adress: conyuge.residenceAdress,
            country: conyuge.country,
            number_tel: conyuge.numberTel,
            number_phone: conyuge.numberPhone,
            business_name: conyuge.businessName,
            job_role: conyuge.jobRole,
            modelConyugeExpeditionCity: { name: conyugeExpeditionCity },
            modelConyugeExpeditionDepartment: { name: conyugeExpeditionDepartment },
            modelConyugeCity: { name: conyugeCity },
            modelConyugeDepartment: { name: conyugeDepartment },
            modelTypeOccupation: { concept: conyugeOccupation },
            modelTypeContract: { concept: conyugeContract },
          }
        : null,
      referencesFamily,
      referencesPersonal,
      dependentsInformations: dependents.map((d) => ({
        names: d.names,
        type_identity: d.typeIdentity,
        number_identity: d.numberIdentity,
        relationship: d.relationship,
        porcentage: d.porcentage,
      })),
      incomesInformations: incomes
        ? {
            fixed_activity: incomes.fixedActivity,
            business: incomes.business,
            pension: incomes.pension,
            rents: incomes.rents,
            others: incomes.others,
            total: incomes.total,
          }
        : null,
      expensesInformations: expenses
        ? {
            payments: expenses.payments,
            family_expenses: expenses.familyExpenses,
            personal_expenses: expenses.personalExpenses,
            financial_obligations: expenses.financialObligations,
            other_expenses: expenses.otherExpenses,
            total: expenses.total,
          }
        : null,
      assetsInformations: assets.map((a) => ({
        type_asset: a.typeAsset,
        description: a.description,
        commercial_value: a.commercialValue,
        isMortgage: a.isMortgage,
      })),
      totalAssets: assets.reduce((sum, a) => sum + Number(a.commercialValue), 0),
      passivesInformations: passives.map((p) => ({
        debt: p.debt,
        quantity: p.quantity,
        value_passive: p.valuePassive,
        entity_passive: p.entityPassive,
      })),
      totalPassives: passives.reduce((sum, p) => sum + Number(p.valuePassive), 0),
      currencyOperations: currencies.map((c) => ({
        bank: c.bank,
        city: c.city,
        country: c.country,
        currency: c.currency,
        number_account: c.numberAccount,
      })),
    };
  }

  private async mapReferences(items: ReferenceInformation[]) {
    return Promise.all(
      items.map(async (r) => ({
        names: r.names,
        residence_adress: r.residenceAdress,
        number_phone: r.numberPhone,
        relationship: r.relationship,
        modelReferencesCity: { name: await this.lookupLabel(this.locations, r.city, 'name') },
        modelReferencesDepartment: {
          name: await this.lookupLabel(this.departments, r.department, 'name'),
        },
      })),
    );
  }

  private async lookupLabel<T extends { code: string | number }>(
    repository: Repository<T>,
    code: string | number | null | undefined,
    field: 'name' | 'concept',
  ): Promise<string | null> {
    if (code === null || code === undefined || code === '') return null;
    const row = await repository.findOne({
      where: { code } as unknown as Parameters<typeof repository.findOne>[0]['where'],
    });
    return row ? ((row as unknown as Record<string, string>)[field] ?? null) : null;
  }
}
