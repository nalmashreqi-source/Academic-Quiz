import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PASSWORD_HASHER } from './application/interfaces/password-hasher.interface.js';
import { TOKEN_SERVICE } from './application/interfaces/token-service.interface.js';
import { GetCurrentUserUseCase } from './application/use-cases/get-current-user.use-case.js';
import { LoginUseCase } from './application/use-cases/login.use-case.js';
import { RegisterUseCase } from './application/use-cases/register.use-case.js';
import { USER_REPOSITORY } from './domain/interfaces/user.repository.js';
import { validateEnvironment } from './infrastructure/config/env.validation.js';
import { PrismaModule } from './infrastructure/database/prisma.module.js';
import { PrismaUserRepository } from './infrastructure/repositories/prisma-user.repository.js';
import { JwtTokenService } from './infrastructure/security/jwt-token.service.js';
import { ScryptPasswordHasher } from './infrastructure/security/scrypt-password-hasher.service.js';
import { AuthController } from './presentation/controllers/auth.controller.js';
import { DomainExceptionFilter } from './presentation/filters/domain-exception.filter.js';
import { JwtAuthGuard } from './presentation/guards/jwt-auth.guard.js';
import { RolesGuard } from './presentation/guards/roles.guard.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnvironment,
    }),
    PrismaModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: (config.get<string>('JWT_EXPIRES_IN') ?? '1d') as `${number}${'s' | 'm' | 'h' | 'd'}`,
        },
      }),
    }),
  ],
  controllers: [AppController, AuthController],
  providers: [
    AppService,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    { provide: PASSWORD_HASHER, useClass: ScryptPasswordHasher },
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
    RegisterUseCase,
    LoginUseCase,
    GetCurrentUserUseCase,
    JwtAuthGuard,
    RolesGuard,
    { provide: APP_FILTER, useClass: DomainExceptionFilter },
  ],
  exports: [TOKEN_SERVICE, JwtAuthGuard, RolesGuard],
})
export class AppModule {}
