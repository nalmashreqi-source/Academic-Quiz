import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { TokenPayload } from '../../application/interfaces/token-service.interface.js';
import { GetExamResultsUseCase } from '../../application/use-cases/get-exam-results.use-case.js';
import { GetStudentResultUseCase } from '../../application/use-cases/get-student-result.use-case.js';
import { ListStudentResultsHistoryUseCase } from '../../application/use-cases/list-student-results-history.use-case.js';
import { PublishExamResultsUseCase } from '../../application/use-cases/publish-exam-results.use-case.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { CurrentUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';

@ApiTags('results')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('results')
export class ResultsController {
  constructor(
    private readonly getStudentResultUseCase: GetStudentResultUseCase,
    private readonly listStudentResultsHistoryUseCase: ListStudentResultsHistoryUseCase,
    private readonly getExamResultsUseCase: GetExamResultsUseCase,
    private readonly publishExamResultsUseCase: PublishExamResultsUseCase,
  ) {}

  @Get('my-history')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'List all attempts and published results for the current student (FR-17)' })
  listMyHistory(@CurrentUser() user: TokenPayload) {
    return this.listStudentResultsHistoryUseCase.execute(user.sub);
  }

  @Get('attempts/:attemptId')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Get detailed result for a specific attempt owned by student (FR-17)' })
  getMyAttemptResult(
    @Param('attemptId', ParseIntPipe) attemptId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.getStudentResultUseCase.execute(attemptId, user.sub);
  }

  @Get('exams/:examId')
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'List all student results for an exam (instructor/admin only, FR-17)' })
  getExamResults(
    @Param('examId', ParseIntPipe) examId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.getExamResultsUseCase.execute(examId, user.sub, user.role);
  }

  @Post('exams/:examId/publish')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Publish all unpublished results for an exam (FR-17, BRULE-07)' })
  publishExamResults(
    @Param('examId', ParseIntPipe) examId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.publishExamResultsUseCase.execute(examId, user.sub, user.role);
  }
}
