import {
  Body,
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
import { JoinExamUseCase } from '../../application/use-cases/join-exam.use-case.js';
import { ListAvailableExamsUseCase } from '../../application/use-cases/list-available-exams.use-case.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { CurrentUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { JoinExamDto } from '../dto/attempt.dto.js';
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
}
