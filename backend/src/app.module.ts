import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PASSWORD_HASHER } from './application/interfaces/password-hasher.interface.js';
import { TOKEN_SERVICE } from './application/interfaces/token-service.interface.js';
import { ChangePasswordUseCase } from './application/use-cases/change-password.use-case.js';
import { CreateCourseUseCase } from './application/use-cases/create-course.use-case.js';
import { DeleteCourseUseCase } from './application/use-cases/delete-course.use-case.js';
import { EnrollStudentUseCase } from './application/use-cases/enroll-student.use-case.js';
import { GetCourseUseCase } from './application/use-cases/get-course.use-case.js';
import { GetCurrentUserUseCase } from './application/use-cases/get-current-user.use-case.js';
import { JoinExamUseCase } from './application/use-cases/join-exam.use-case.js';
import { ListAvailableExamsUseCase } from './application/use-cases/list-available-exams.use-case.js';
import { ListCourseStudentsUseCase } from './application/use-cases/list-course-students.use-case.js';
import { ListCoursesUseCase } from './application/use-cases/list-courses.use-case.js';
import { ListUsersUseCase } from './application/use-cases/list-users.use-case.js';
import { LoginUseCase } from './application/use-cases/login.use-case.js';
import { RegisterUseCase } from './application/use-cases/register.use-case.js';
import { UnenrollStudentUseCase } from './application/use-cases/unenroll-student.use-case.js';
import { UpdateCourseUseCase } from './application/use-cases/update-course.use-case.js';
import { UpdateProfileUseCase } from './application/use-cases/update-profile.use-case.js';
import { UpdateUserRoleUseCase } from './application/use-cases/update-user-role.use-case.js';
import { UpdateUserStatusUseCase } from './application/use-cases/update-user-status.use-case.js';
import { ATTEMPT_REPOSITORY } from './domain/interfaces/attempt.repository.js';
import { COURSE_REPOSITORY } from './domain/interfaces/course.repository.js';
import { ENROLLMENT_REPOSITORY } from './domain/interfaces/enrollment.repository.js';
import { USER_REPOSITORY } from './domain/interfaces/user.repository.js';
import { validateEnvironment } from './infrastructure/config/env.validation.js';
import { PrismaModule } from './infrastructure/database/prisma.module.js';
import { PrismaAttemptRepository } from './infrastructure/repositories/prisma-attempt.repository.js';
import { PrismaCourseRepository } from './infrastructure/repositories/prisma-course.repository.js';
import { PrismaEnrollmentRepository } from './infrastructure/repositories/prisma-enrollment.repository.js';
import { PrismaUserRepository } from './infrastructure/repositories/prisma-user.repository.js';
import { JwtTokenService } from './infrastructure/security/jwt-token.service.js';
import { ScryptPasswordHasher } from './infrastructure/security/scrypt-password-hasher.service.js';
import { AttemptsController } from './presentation/controllers/attempts.controller.js';
import { AuthController } from './presentation/controllers/auth.controller.js';
import { CoursesController } from './presentation/controllers/courses.controller.js';
import { UsersController } from './presentation/controllers/users.controller.js';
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
  controllers: [
    AppController,
    AuthController,
    UsersController,
    CoursesController,
    AttemptsController,
  ],
  providers: [
    AppService,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    { provide: COURSE_REPOSITORY, useClass: PrismaCourseRepository },
    { provide: ENROLLMENT_REPOSITORY, useClass: PrismaEnrollmentRepository },
    { provide: ATTEMPT_REPOSITORY, useClass: PrismaAttemptRepository },
    { provide: PASSWORD_HASHER, useClass: ScryptPasswordHasher },
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
    RegisterUseCase,
    LoginUseCase,
    GetCurrentUserUseCase,
    UpdateProfileUseCase,
    ChangePasswordUseCase,
    ListUsersUseCase,
    UpdateUserRoleUseCase,
    UpdateUserStatusUseCase,
    CreateCourseUseCase,
    ListCoursesUseCase,
    GetCourseUseCase,
    UpdateCourseUseCase,
    DeleteCourseUseCase,
    EnrollStudentUseCase,
    ListCourseStudentsUseCase,
    UnenrollStudentUseCase,
    ListAvailableExamsUseCase,
    JoinExamUseCase,
    JwtAuthGuard,
    RolesGuard,
    { provide: APP_FILTER, useClass: DomainExceptionFilter },
  ],
  exports: [TOKEN_SERVICE, JwtAuthGuard, RolesGuard],
})
export class AppModule {}
