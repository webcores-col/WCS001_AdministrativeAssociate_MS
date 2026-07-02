import { Body, Controller, Get, Inject, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { OneToOneInformationService } from './common/one-to-one-information.service';
import { UpsertExpensesInformationDto } from './dto/upsert-expenses-information.dto';
import { ExpensesInformation } from './entities/expenses-information.entity';
import { EXPENSES_INFORMATION_SERVICE } from './informations.tokens';

@ApiTags('associate-informations')
@ApiBearerAuth()
@Controller('associate/financial-informations/expenses')
export class ExpensesInformationController {
  constructor(
    @Inject(EXPENSES_INFORMATION_SERVICE)
    private readonly service: OneToOneInformationService<ExpensesInformation>,
  ) {}

  @Post('add')
  @RequirePermissions('associates:write')
  async upsert(@Body() dto: UpsertExpensesInformationDto, @CurrentUser() user: AuthenticatedUser) {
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
