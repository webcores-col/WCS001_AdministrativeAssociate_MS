import { Body, Controller, Delete, Get, Inject, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { OneToManyInformationService } from './common/one-to-many-information.service';
import { AddPassiveDto } from './dto/add-passive.dto';
import { PassiveInformation } from './entities/passive-information.entity';
import { PASSIVES_SERVICE } from './informations.tokens';

@ApiTags('associate-informations')
@ApiBearerAuth()
@Controller('associate/financial-informations/passives')
export class PassivesInformationController {
  constructor(
    @Inject(PASSIVES_SERVICE)
    private readonly service: OneToManyInformationService<PassiveInformation>,
  ) {}

  @Post('add')
  @RequirePermissions('associates:write')
  async add(@Body() dto: AddPassiveDto, @CurrentUser() user: AuthenticatedUser) {
    const { numberIdentity, ...payload } = dto;
    const data = await this.service.add(numberIdentity, user.username, payload);
    return { message: 'Se ha registrado el pasivo correctamente', data };
  }

  @Get(':numberIdentity')
  @RequirePermissions('associates:read')
  async list(@Param('numberIdentity') numberIdentity: string) {
    return this.service.list(numberIdentity);
  }

  @Delete('remove/:numberIdentity/:itemId')
  @RequirePermissions('associates:write')
  async remove(
    @Param('numberIdentity') numberIdentity: string,
    @Param('itemId', ParseIntPipe) itemId: number,
  ) {
    await this.service.remove(numberIdentity, itemId);
    return { message: 'Se ha eliminado el pasivo correctamente' };
  }
}
