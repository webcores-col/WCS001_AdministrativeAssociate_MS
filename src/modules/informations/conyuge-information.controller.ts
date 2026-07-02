import { Body, Controller, Get, Inject, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { OneToOneInformationService } from './common/one-to-one-information.service';
import { UpsertConyugeInformationDto } from './dto/upsert-conyuge-information.dto';
import { ConyugeInformation } from './entities/conyuge-information.entity';
import { CONYUGE_INFORMATION_SERVICE } from './informations.tokens';

@ApiTags('associate-informations')
@ApiBearerAuth()
@Controller('associate/conyuge-informations')
export class ConyugeInformationController {
  constructor(
    @Inject(CONYUGE_INFORMATION_SERVICE)
    private readonly service: OneToOneInformationService<ConyugeInformation>,
  ) {}

  @Post('add')
  @RequirePermissions('associates:write')
  async upsert(@Body() dto: UpsertConyugeInformationDto, @CurrentUser() user: AuthenticatedUser) {
    const { numberIdentity, conyugeNumberIdentity, ...payload } = dto;
    const data = await this.service.upsert(numberIdentity, user.username, {
      ...payload,
      numberIdentity: conyugeNumberIdentity,
    });
    return { message: 'Se han guardado los cambios correctamente', data };
  }

  @Get(':numberIdentity')
  @RequirePermissions('associates:read')
  async get(@Param('numberIdentity') numberIdentity: string) {
    return this.service.get(numberIdentity);
  }
}
