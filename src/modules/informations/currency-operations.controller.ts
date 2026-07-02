import { Body, Controller, Delete, Get, Inject, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { OneToManyInformationService } from './common/one-to-many-information.service';
import { AddCurrencyOperationDto } from './dto/add-currency-operation.dto';
import { CurrencyOperation } from './entities/currency-operation.entity';
import { CURRENCY_OPERATIONS_SERVICE } from './informations.tokens';

@ApiTags('associate-informations')
@ApiBearerAuth()
@Controller('associate/currency-operations')
export class CurrencyOperationsController {
  constructor(
    @Inject(CURRENCY_OPERATIONS_SERVICE)
    private readonly service: OneToManyInformationService<CurrencyOperation>,
  ) {}

  @Post('add')
  @RequirePermissions('associates:write')
  async add(@Body() dto: AddCurrencyOperationDto, @CurrentUser() user: AuthenticatedUser) {
    const { numberIdentity, ...payload } = dto;
    const data = await this.service.add(numberIdentity, user.username, payload);
    return { message: 'Se ha registrado la operación en divisa correctamente', data };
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
    return { message: 'Se ha eliminado la operación en divisa correctamente' };
  }
}
