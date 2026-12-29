import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { TokenPayload } from '../../application/interfaces/token-service.interface.js';
import { GetAttemptSessionUseCase } from '../../application/use-cases/get-attempt-session.use-case.js';
import { JoinExamUseCase } from '../../application/use-cases/join-exam.use-case.js';
import { ListAvailableExamsUseCase } from '../../application/use-cases/list-available-exams.use-case.js';
import { SaveAnswerUseCase } from '../../application/use-cases/save-answer.use-case.js';
import { StartAttemptUseCase } from '../../application/use-cases/start-attempt.use-case.js';
import { SubmitAttemptUseCase } from '../../application/use-cases/submit-attempt.use-case.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { CurrentUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { JoinExamDto, SaveAnswerDto } from '../dto/attempt.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';

@ApiTags('attempts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('attempts')
export class AttemptsController {
  constructor(
    private readonly listAvailableExamsUseCase: ListAvailableExamsUseCase,
    private readonly joinExamUseCase: JoinExamUseCase,
    private readonly startAttemptUseCase: StartAttemptUseCase,
    private readonly getAttemptSessionUseCase: GetAttemptSessionUseCase,
    private readonly saveAnswerUseCase: SaveAnswerUseCase,
    private readonly submitAttemptUseCase: SubmitAttemptUseCase,
  ) {}

  @Get('available-exams')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'List published exams available to the current student (FR-08)' })
  listAvailableExams(@CurrentUser() user: TokenPayload) {
    return this.listAvailableExamsUseCase.execute(user.sub);
  }

  @Post('join')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Find exam by code or id and load instructions before starting (FR-09, FR-10)' })
  joinExam(@Body() body: JoinExamDto, @CurrentUser() user: TokenPayload) {
    return this.joinExamUseCase.execute({
      studentId: user.sub,
      code: body.code,
      examId: body.examId,
    });
  }

  @Get('exams/:examId/instructions')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Get exam instructions and eligibility details by examId (FR-10)' })
  getExamInstructions(
    @Param('examId', ParseIntPipe) examId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.joinExamUseCase.execute({
      studentId: user.sub,
      examId,
    });
  }

  @Post('exams/:examId/start')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Start a new attempt or resume an active one without answer keys (FR-11, FR-12)' })
  startAttempt(
    @Param('examId', ParseIntPipe) examId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.startAttemptUseCase.execute(examId, user.sub);
  }

  @Get(':attemptId/session')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Restore an active attempt session and questions (FR-12, NFR-07)' })
  getSession(
    @Param('attemptId', ParseIntPipe) attemptId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.getAttemptSessionUseCase.execute(attemptId, user.sub);
  }

  @Put(':attemptId/answers')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Save or update a student answer during an active attempt (FR-13, FR-14)' })
  saveAnswer(
    @Param('attemptId', ParseIntPipe) attemptId: number,
    @Body() body: SaveAnswerDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.saveAnswerUseCase.execute({
      attemptId,
      studentId: user.sub,
      questionId: body.questionId,
      choiceId: body.choiceId,
    });
  }

  @Post(':attemptId/submit')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Submit attempt, close it, and auto-grade objective answers (FR-15, FR-16)' })
  submitAttempt(
    @Param('attemptId', ParseIntPipe) attemptId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.submitAttemptUseCase.execute(attemptId, user.sub);
  }
}
