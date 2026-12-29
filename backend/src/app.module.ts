import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PASSWORD_HASHER } from './application/interfaces/password-hasher.interface.js';
import { TOKEN_SERVICE } from './application/interfaces/token-service.interface.js';
import { ExamEligibilityService } from './application/services/exam-eligibility.service.js';
import { ExamsService } from './application/services/exams.service.js';
import { AssignStudentGroupUseCase } from './application/use-cases/assign-student-group.use-case.js';
import { ChangePasswordUseCase } from './application/use-cases/change-password.use-case.js';
import { CreateCourseUseCase } from './application/use-cases/create-course.use-case.js';
import { CreateGroupUseCase } from './application/use-cases/create-group.use-case.js';
import { DeleteCourseUseCase } from './application/use-cases/delete-course.use-case.js';
import { DeleteGroupUseCase } from './application/use-cases/delete-group.use-case.js';
import { EnrollStudentUseCase } from './application/use-cases/enroll-student.use-case.js';
import { GetAttemptSessionUseCase } from './application/use-cases/get-attempt-session.use-case.js';
import { GetCourseUseCase } from './application/use-cases/get-course.use-case.js';
import { GetCurrentUserUseCase } from './application/use-cases/get-current-user.use-case.js';
import { GetExamResultsUseCase } from './application/use-cases/get-exam-results.use-case.js';
import { GetInstructorWorkspaceUseCase } from './application/use-cases/get-instructor-workspace.use-case.js';
import { GetStudentResultUseCase } from './application/use-cases/get-student-result.use-case.js';
import { GetUserByIdUseCase } from './application/use-cases/get-user-by-id.use-case.js';
import { GetWorkspaceOverviewUseCase } from './application/use-cases/get-workspace-overview.use-case.js';
import { JoinExamUseCase } from './application/use-cases/join-exam.use-case.js';
import { ListAvailableExamsUseCase } from './application/use-cases/list-available-exams.use-case.js';
import { ListCourseGroupsUseCase } from './application/use-cases/list-course-groups.use-case.js';
import { ListCourseStudentsUseCase } from './application/use-cases/list-course-students.use-case.js';
import { ListCoursesUseCase } from './application/use-cases/list-courses.use-case.js';
import { ListStudentResultsHistoryUseCase } from './application/use-cases/list-student-results-history.use-case.js';
import { ListUsersUseCase } from './application/use-cases/list-users.use-case.js';
import { LoginUseCase } from './application/use-cases/login.use-case.js';
import { MonitorExamUseCase } from './application/use-cases/monitor-exam.use-case.js';
import { PublishExamResultsUseCase } from './application/use-cases/publish-exam-results.use-case.js';
import { RegisterUseCase } from './application/use-cases/register.use-case.js';
import { SaveAnswerUseCase } from './application/use-cases/save-answer.use-case.js';
import { StartAttemptUseCase } from './application/use-cases/start-attempt.use-case.js';
import { SubmitAttemptUseCase } from './application/use-cases/submit-attempt.use-case.js';
import { UnenrollStudentUseCase } from './application/use-cases/unenroll-student.use-case.js';
import { UpdateCourseUseCase } from './application/use-cases/update-course.use-case.js';
import { UpdateGroupUseCase } from './application/use-cases/update-group.use-case.js';
import { UpdateProfileUseCase } from './application/use-cases/update-profile.use-case.js';
import { UpdateUserRoleUseCase } from './application/use-cases/update-user-role.use-case.js';
import { UpdateUserStatusUseCase } from './application/use-cases/update-user-status.use-case.js';
import { ATTEMPT_REPOSITORY } from './domain/interfaces/attempt.repository.js';
import { COURSE_REPOSITORY } from './domain/interfaces/course.repository.js';
import { ENROLLMENT_REPOSITORY } from './domain/interfaces/enrollment.repository.js';
import { EXAM_REPOSITORY } from './domain/interfaces/exam.repository.js';
import { GROUP_REPOSITORY } from './domain/interfaces/group.repository.js';
import { RESULT_REPOSITORY } from './domain/interfaces/result.repository.js';
import { USER_REPOSITORY } from './domain/interfaces/user.repository.js';
import { WORKSPACE_QUERY_REPOSITORY } from './domain/interfaces/workspace.repository.js';
import { validateEnvironment } from './infrastructure/config/env.validation.js';
import { PrismaModule } from './infrastructure/database/prisma.module.js';
import { PrismaAttemptRepository } from './infrastructure/repositories/prisma-attempt.repository.js';
import { PrismaCourseRepository } from './infrastructure/repositories/prisma-course.repository.js';
import { PrismaEnrollmentRepository } from './infrastructure/repositories/prisma-enrollment.repository.js';
import { PrismaExamRepository } from './infrastructure/repositories/prisma-exam.repository.js';
import { PrismaGroupRepository } from './infrastructure/repositories/prisma-group.repository.js';
import { PrismaResultRepository } from './infrastructure/repositories/prisma-result.repository.js';
import { PrismaUserRepository } from './infrastructure/repositories/prisma-user.repository.js';
import { PrismaWorkspaceQueryRepository } from './infrastructure/repositories/prisma-workspace.repository.js';
import { JwtTokenService } from './infrastructure/security/jwt-token.service.js';
import { ScryptPasswordHasher } from './infrastructure/security/scrypt-password-hasher.service.js';
import { AttemptsController } from './presentation/controllers/attempts.controller.js';
import { AuthController } from './presentation/controllers/auth.controller.js';
import { CoursesController } from './presentation/controllers/courses.controller.js';
import { ExamsController } from './presentation/controllers/exams.controller.js';
import { GroupsController } from './presentation/controllers/groups.controller.js';
import { MonitoringController } from './presentation/controllers/monitoring.controller.js';
import { ResultsController } from './presentation/controllers/results.controller.js';
import { UsersController } from './presentation/controllers/users.controller.js';
import { WorkspaceController } from './presentation/controllers/workspace.controller.js';
import { DomainExceptionFilter } from './presentation/filters/domain-exception.filter.js';
import { ActiveUserGuard } from './presentation/guards/active-user.guard.js';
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
    WorkspaceController,
    CoursesController,
    GroupsController,
    ExamsController,
    AttemptsController,
    ResultsController,
    MonitoringController,
  ],
  providers: [
    AppService,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    { provide: WORKSPACE_QUERY_REPOSITORY, useClass: PrismaWorkspaceQueryRepository },
    { provide: COURSE_REPOSITORY, useClass: PrismaCourseRepository },
    { provide: GROUP_REPOSITORY, useClass: PrismaGroupRepository },
    { provide: ENROLLMENT_REPOSITORY, useClass: PrismaEnrollmentRepository },
    { provide: EXAM_REPOSITORY, useClass: PrismaExamRepository },
    { provide: ATTEMPT_REPOSITORY, useClass: PrismaAttemptRepository },
    { provide: RESULT_REPOSITORY, useClass: PrismaResultRepository },
    { provide: PASSWORD_HASHER, useClass: ScryptPasswordHasher },
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
    RegisterUseCase,
    LoginUseCase,
    GetCurrentUserUseCase,
    GetUserByIdUseCase,
    GetWorkspaceOverviewUseCase,
    GetInstructorWorkspaceUseCase,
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
    ExamEligibilityService,
    ExamsService,
    ListAvailableExamsUseCase,
    JoinExamUseCase,
    StartAttemptUseCase,
    GetAttemptSessionUseCase,
    SaveAnswerUseCase,
    SubmitAttemptUseCase,
    GetStudentResultUseCase,
    ListStudentResultsHistoryUseCase,
    GetExamResultsUseCase,
    PublishExamResultsUseCase,
    MonitorExamUseCase,
    JwtAuthGuard,
    ActiveUserGuard,
    RolesGuard,
    { provide: APP_FILTER, useClass: DomainExceptionFilter },
  ],
  exports: [
    TOKEN_SERVICE,
    JwtAuthGuard,
    ActiveUserGuard,
    RolesGuard,
    GROUP_REPOSITORY,
    ENROLLMENT_REPOSITORY,
    ExamEligibilityService,
  ],
})
export class AppModule {}
