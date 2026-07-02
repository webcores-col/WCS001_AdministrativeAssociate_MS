import { Body, Controller, Get, Inject, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { OneToOneInformationService } from './common/one-to-one-information.service';
import { UpsertEconomicActivityDto } from './dto/upsert-economic-activity.dto';
import { EconomicActivity } from './entities/economic-activity.entity';
import { ECONOMIC_ACTIVITY_SERVICE } from './informations.tokens';

@ApiTags('associate-informations')
@ApiBearerAuth()
@Controller('associate/economic-activity')
export class EconomicActivityController {
  constructor(
    @Inject(ECONOMIC_ACTIVITY_SERVICE)
    private readonly service: OneToOneInformationService<EconomicActivity>,
  ) {}

  @Post('add')
  @RequirePermissions('associates:write')
  async upsert(@Body() dto: UpsertEconomicActivityDto, @CurrentUser() user: AuthenticatedUser) {
    const { numberIdentity, ...payload } = dto;
    const data = await this.service.upsert(numberIdentity, user.username, payload);
    return { message: 'Se han guardado los cambios correctamente', data };
  }

  @Get(':numberIdentity')
  @RequirePermissions('associates:read')
  async get(@Param('numberIdentity') numberIdentity: string) {
    return this.service.get(numberIdentity);
  }
}
