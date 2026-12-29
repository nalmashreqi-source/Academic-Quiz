import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PASSWORD_HASHER } from './application/interfaces/password-hasher.interface.js';
import { TOKEN_SERVICE } from './application/interfaces/token-service.interface.js';
import { LEARNING_FILE_STORAGE } from './application/interfaces/learning-file-storage.interface.js';
import { ExamEligibilityService } from './application/services/exam-eligibility.service.js';
import { AssignStudentGroupUseCase } from './application/use-cases/assign-student-group.use-case.js';
import { CreateQuestionUseCase } from './application/use-cases/create-question.use-case.js';
import { DeleteQuestionUseCase } from './application/use-cases/delete-question.use-case.js';
import { DeleteLearningFileUseCase } from './application/use-cases/delete-learning-file.use-case.js';
import { DownloadLearningFileUseCase } from './application/use-cases/download-learning-file.use-case.js';
import { GetQuestionUseCase } from './application/use-cases/get-question.use-case.js';
import { ListLearningFilesUseCase } from './application/use-cases/list-learning-files.use-case.js';
import { ListQuestionsUseCase } from './application/use-cases/list-questions.use-case.js';
import { UpdateQuestionUseCase } from './application/use-cases/update-question.use-case.js';
import { UploadLearningFileUseCase } from './application/use-cases/upload-learning-file.use-case.js';
import { ChangePasswordUseCase } from './application/use-cases/change-password.use-case.js';
import { CreateCourseUseCase } from './application/use-cases/create-course.use-case.js';
import { CreateGroupUseCase } from './application/use-cases/create-group.use-case.js';
import { DeleteCourseUseCase } from './application/use-cases/delete-course.use-case.js';
import { DeleteGroupUseCase } from './application/use-cases/delete-group.use-case.js';
import { EnrollStudentUseCase } from './application/use-cases/enroll-student.use-case.js';
import { GetCourseUseCase } from './application/use-cases/get-course.use-case.js';
import { GetCurrentUserUseCase } from './application/use-cases/get-current-user.use-case.js';
import { ListCourseGroupsUseCase } from './application/use-cases/list-course-groups.use-case.js';
import { ListCourseStudentsUseCase } from './application/use-cases/list-course-students.use-case.js';
import { ListCoursesUseCase } from './application/use-cases/list-courses.use-case.js';
import { ListUsersUseCase } from './application/use-cases/list-users.use-case.js';
import { LoginUseCase } from './application/use-cases/login.use-case.js';
import { RegisterUseCase } from './application/use-cases/register.use-case.js';
import { UnenrollStudentUseCase } from './application/use-cases/unenroll-student.use-case.js';
import { UpdateCourseUseCase } from './application/use-cases/update-course.use-case.js';
import { UpdateGroupUseCase } from './application/use-cases/update-group.use-case.js';
import { UpdateProfileUseCase } from './application/use-cases/update-profile.use-case.js';
import { UpdateUserRoleUseCase } from './application/use-cases/update-user-role.use-case.js';
import { UpdateUserStatusUseCase } from './application/use-cases/update-user-status.use-case.js';
import { COURSE_REPOSITORY } from './domain/interfaces/course.repository.js';
import { ENROLLMENT_REPOSITORY } from './domain/interfaces/enrollment.repository.js';
import { GROUP_REPOSITORY } from './domain/interfaces/group.repository.js';
import { LEARNING_FILE_REPOSITORY } from './domain/interfaces/learning-file.repository.js';
import { QUESTION_REPOSITORY } from './domain/interfaces/question.repository.js';
import { USER_REPOSITORY } from './domain/interfaces/user.repository.js';
import { validateEnvironment } from './infrastructure/config/env.validation.js';
import { PrismaModule } from './infrastructure/database/prisma.module.js';
import { PrismaCourseRepository } from './infrastructure/repositories/prisma-course.repository.js';
import { PrismaEnrollmentRepository } from './infrastructure/repositories/prisma-enrollment.repository.js';
import { PrismaGroupRepository } from './infrastructure/repositories/prisma-group.repository.js';
import { PrismaUserRepository } from './infrastructure/repositories/prisma-user.repository.js';
import { PrismaQuestionRepository } from './infrastructure/repositories/prisma-question.repository.js';
import { PrismaLearningFileRepository } from './infrastructure/repositories/prisma-learning-file.repository.js';
import { JwtTokenService } from './infrastructure/security/jwt-token.service.js';
import { ScryptPasswordHasher } from './infrastructure/security/scrypt-password-hasher.service.js';
import { AuthController } from './presentation/controllers/auth.controller.js';
import { CoursesController } from './presentation/controllers/courses.controller.js';
import { GroupsController } from './presentation/controllers/groups.controller.js';
import { UsersController } from './presentation/controllers/users.controller.js';
import { QuestionsController } from './presentation/controllers/questions.controller.js';
import { LearningFilesController } from './presentation/controllers/learning-files.controller.js';
import { DomainExceptionFilter } from './presentation/filters/domain-exception.filter.js';
import { JwtAuthGuard } from './presentation/guards/jwt-auth.guard.js';
import { RolesGuard } from './presentation/guards/roles.guard.js';
import { LocalLearningFileStorage } from './infrastructure/storage/local-learning-file-storage.service.js';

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
    GroupsController,
    QuestionsController,
    LearningFilesController,
  ],
  providers: [
    AppService,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    { provide: COURSE_REPOSITORY, useClass: PrismaCourseRepository },
    { provide: GROUP_REPOSITORY, useClass: PrismaGroupRepository },
    { provide: ENROLLMENT_REPOSITORY, useClass: PrismaEnrollmentRepository },
    { provide: QUESTION_REPOSITORY, useClass: PrismaQuestionRepository },
    { provide: LEARNING_FILE_REPOSITORY, useClass: PrismaLearningFileRepository },
    { provide: LEARNING_FILE_STORAGE, useClass: LocalLearningFileStorage },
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
    CreateGroupUseCase,
    ListCourseGroupsUseCase,
    UpdateGroupUseCase,
    DeleteGroupUseCase,
    AssignStudentGroupUseCase,
    CreateQuestionUseCase,
    ListQuestionsUseCase,
    GetQuestionUseCase,
    UpdateQuestionUseCase,
    DeleteQuestionUseCase,
    DeleteLearningFileUseCase,
    UploadLearningFileUseCase,
    ListLearningFilesUseCase,
    DownloadLearningFileUseCase,
    ExamEligibilityService,
    JwtAuthGuard,
    RolesGuard,
    { provide: APP_FILTER, useClass: DomainExceptionFilter },
  ],
  exports: [
    TOKEN_SERVICE,
    JwtAuthGuard,
    RolesGuard,
    GROUP_REPOSITORY,
    ENROLLMENT_REPOSITORY,
    ExamEligibilityService,
  ],
})
export class AppModule {}
