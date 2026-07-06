import { Body, Controller, Get, Ip, Post, Headers } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { LoginDto, RefreshDto } from './dto/login.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Public()
  @Throttle({
    default: {
      limit: () => parseInt(process.env.THROTTLE_LOGIN_LIMIT ?? '5', 10),
      ttl: () => parseInt(process.env.THROTTLE_TTL_SECONDS ?? '60', 10) * 1000,
    },
  })
  @Post('login')
  async login(@Body() dto: LoginDto, @Headers('user-agent') userAgent: string, @Ip() ip: string) {
    const user = await this.authService.validateCredentials(dto.username, dto.password);

    if (dto.gettoken === false) {
      return { user };
    }

    const tokens = await this.authService.issueTokenPair(user, { userAgent, ip });
    return { user, ...tokens };
  }

  @Public()
  @Post('refresh')
  async refresh(
    @Body() dto: RefreshDto,
    @Headers('user-agent') userAgent: string,
    @Ip() ip: string,
  ) {
    return this.authService.refresh(dto.refreshToken, { userAgent, ip });
  }

  @Post('logout')
  async logout(@Body() dto: RefreshDto) {
    await this.authService.logout(dto.refreshToken);
    return { message: 'Sesión cerrada' };
  }

  @ApiBearerAuth()
  @Get('validate')
  validate(@CurrentUser() user: AuthenticatedUser) {
    return { valid: true, user };
  }
}
