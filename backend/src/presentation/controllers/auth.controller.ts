import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { TokenPayload } from '../../application/interfaces/token-service.interface.js';
import { ChangePasswordUseCase } from '../../application/use-cases/change-password.use-case.js';
import { GetCurrentUserUseCase } from '../../application/use-cases/get-current-user.use-case.js';
import { LoginUseCase } from '../../application/use-cases/login.use-case.js';
import { RegisterUseCase } from '../../application/use-cases/register.use-case.js';
import { UpdateProfileUseCase } from '../../application/use-cases/update-profile.use-case.js';
import { CurrentUser } from '../decorators/current-user.decorator.js';
import {
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
  UpdateProfileDto,
} from '../dto/auth.dto.js';
import { ActiveUserGuard } from '../guards/active-user.guard.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUseCase: RegisterUseCase,
    private readonly loginUseCase: LoginUseCase,
    private readonly getCurrentUserUseCase: GetCurrentUserUseCase,
    private readonly updateProfileUseCase: UpdateProfileUseCase,
    private readonly changePasswordUseCase: ChangePasswordUseCase,
  ) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new student or instructor account (FR-01)' })
  register(@Body() body: RegisterDto) {
    return this.registerUseCase.execute({
      email: body.email,
      fullName: body.fullName,
      password: body.password,
      role: body.role,
    });
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate with email and password and receive a JWT (FR-01)' })
  login(@Body() body: LoginDto) {
    return this.loginUseCase.execute({
      email: body.email,
      password: body.password,
    });
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, ActiveUserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Acknowledge user logout (stateless JWT client sign-out)' })
  logout(): void {
    // Stateless JWT flow: clients clear their stored access token after this call.
  }

  @Get('me')
  @UseGuards(JwtAuthGuard, ActiveUserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the currently authenticated user profile' })
  me(@CurrentUser() user: TokenPayload) {
    return this.getCurrentUserUseCase.execute(user.sub);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard, ActiveUserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update the currently authenticated user profile' })
  updateMe(@CurrentUser() user: TokenPayload, @Body() body: UpdateProfileDto) {
    return this.updateProfileUseCase.execute({
      userId: user.sub,
      fullName: body.fullName,
      email: body.email,
    });
  }

  @Patch('change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, ActiveUserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change the currently authenticated user password' })
  changePassword(@CurrentUser() user: TokenPayload, @Body() body: ChangePasswordDto) {
    return this.changePasswordUseCase.execute({
      userId: user.sub,
      currentPassword: body.currentPassword,
      newPassword: body.newPassword,
    });
  }
}
