import { Body, Controller, Delete, Get, Inject, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { OneToManyInformationService } from './common/one-to-many-information.service';
import { AddDependentDto } from './dto/add-dependent.dto';
import { DependentInformation } from './entities/dependent-information.entity';
import { DEPENDENTS_SERVICE } from './informations.tokens';

@ApiTags('associate-informations')
@ApiBearerAuth()
@Controller('associate/dependents-informations')
export class DependentsInformationController {
  constructor(
    @Inject(DEPENDENTS_SERVICE)
    private readonly service: OneToManyInformationService<DependentInformation>,
  ) {}

  @Post('add')
  @RequirePermissions('associates:write')
  async add(@Body() dto: AddDependentDto, @CurrentUser() user: AuthenticatedUser) {
    const { numberIdentity, dependentNumberIdentity, ...payload } = dto;
    const data = await this.service.add(numberIdentity, user.username, {
      ...payload,
      numberIdentity: dependentNumberIdentity,
    });
    return { message: 'Se ha registrado el dependiente correctamente', data };
  }

  @Get(':numberIdentity')
  @RequirePermissions('associates:read')
  async list(@Param('numberIdentity') numberIdentity: string) {
    return this.service.list(numberIdentity);
  }

  @Delete(':numberIdentity/:itemId')
  @RequirePermissions('associates:write')
  async remove(
    @Param('numberIdentity') numberIdentity: string,
    @Param('itemId', ParseIntPipe) itemId: number,
  ) {
    await this.service.remove(numberIdentity, itemId);
    return { message: 'Se ha eliminado el dependiente correctamente' };
  }
}
