import { Body, Controller, Delete, Get, Inject, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { OneToManyInformationService } from './common/one-to-many-information.service';
import { AddAssetDto } from './dto/add-asset.dto';
import { AssetInformation } from './entities/asset-information.entity';
import { ASSETS_SERVICE } from './informations.tokens';

@ApiTags('associate-informations')
@ApiBearerAuth()
@Controller('associate/financial-informations/assets')
export class AssetsInformationController {
  constructor(
    @Inject(ASSETS_SERVICE)
    private readonly service: OneToManyInformationService<AssetInformation>,
  ) {}

  @Post('add')
  @RequirePermissions('associates:write')
  async add(@Body() dto: AddAssetDto, @CurrentUser() user: AuthenticatedUser) {
    const { numberIdentity, ...payload } = dto;
    const data = await this.service.add(numberIdentity, user.username, payload);
    return { message: 'Se ha registrado el activo correctamente', data };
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
    return { message: 'Se ha eliminado el activo correctamente' };
  }
}
