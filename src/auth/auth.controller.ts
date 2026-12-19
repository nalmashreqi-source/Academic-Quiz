import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '@nestjs/authentication';
import { RegisterDto } from './dto/register.dto.js';
import { SignInDto } from './dto/sign-in.dto.js';
import { AuthService } from './auth.service.js';

@ApiTags('authentication')
@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @ApiCreatedResponse({ description: 'Registers a student account' })
  register(@Body() body: RegisterDto) {
    return this.auth.register(body);
  }

  @Post('sign-in')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ description: 'Issues a short-lived bearer token' })
  signIn(@Body() body: SignInDto) {
    return this.auth.signIn(body.email, body.password);
  }
}
