import { Body, Controller, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import { AssignRolesDto } from './dto/assign-roles.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('register')
  @RequirePermissions('users:write')
  async register(@Body() dto: CreateUserDto) {
    const user = await this.usersService.create(dto);
    return { user };
  }

  @Post('change-password')
  async changePassword(@Body() dto: ChangePasswordDto) {
    await this.usersService.changePassword(dto);
    return { message: 'Contraseña actualizada' };
  }

  @Get('list')
  @RequirePermissions('users:read')
  async list() {
    return this.usersService.list();
  }

  @Get('data')
  async data(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.findById(user.userId);
  }

  @Put(':id/roles')
  @RequirePermissions('users:write')
  async assignRoles(@Param('id', ParseIntPipe) id: number, @Body() dto: AssignRolesDto) {
    return this.usersService.assignRoles(id, dto);
  }
}
