import { Body, Controller, Delete, Get, Inject, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { OneToManyInformationService } from './common/one-to-many-information.service';
import { AddReferenceDto } from './dto/add-reference.dto';
import { ReferenceInformation } from './entities/reference-information.entity';
import { REFERENCES_SERVICE } from './informations.tokens';

@ApiTags('associate-informations')
@ApiBearerAuth()
@Controller('associate/references-informations')
export class ReferencesInformationController {
  constructor(
    @Inject(REFERENCES_SERVICE)
    private readonly service: OneToManyInformationService<ReferenceInformation>,
  ) {}

  @Post('add')
  @RequirePermissions('associates:write')
  async add(@Body() dto: AddReferenceDto, @CurrentUser() user: AuthenticatedUser) {
    const { numberIdentity, ...payload } = dto;
    const data = await this.service.add(numberIdentity, user.username, payload);
    return { message: 'Se ha registrado la referencia correctamente', data };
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
    return { message: 'Se ha eliminado la referencia correctamente' };
  }
}
