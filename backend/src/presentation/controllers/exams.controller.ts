import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ExamsService } from '../../application/services/exams.service.js';
import type { TokenPayload } from '../../application/interfaces/token-service.interface.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { CurrentUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { CreateExamDto, ReplaceExamQuestionsDto, UpdateExamDto } from '../dto/exam.dto.js';
import { ActiveUserGuard } from '../guards/active-user.guard.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';
import { PositiveIntPipe } from '../pipes/positive-int.pipe.js';

@ApiTags('exams') @ApiBearerAuth()
@UseGuards(JwtAuthGuard, ActiveUserGuard, RolesGuard)
@Roles(UserRole.INSTRUCTOR)
@Controller('exams')
export class ExamsController {
  constructor(private readonly exams: ExamsService) {}
  @Get()
  @ApiOperation({ summary: 'List owned exams and current server-derived status' })
  list(@CurrentUser() user: TokenPayload) { return this.exams.list(user.sub); }

  @Get('eligible-questions/:courseId')
  @ApiOperation({ summary: 'Read-only selection of eligible questions in an owned course' })
  eligible(@CurrentUser() user: TokenPayload, @Param('courseId', PositiveIntPipe) courseId: number) {
    return this.exams.eligibleQuestions(user.sub, courseId);
  }
  @Post()
  @ApiOperation({ summary: 'Create an exam draft' })
  create(@CurrentUser() user: TokenPayload, @Body() body: CreateExamDto) {
    const { courseId, ...input } = body;
    return this.exams.create(user.sub, courseId, input);
  }
  @Get(':examId')
  @ApiOperation({ summary: 'Get an owned exam' })
  get(@CurrentUser() user: TokenPayload, @Param('examId', PositiveIntPipe) examId: number) {
    return this.exams.get(user.sub, examId);
  }
  @Patch(':examId')
  @ApiOperation({ summary: 'Update draft information and schedule' })
  update(@CurrentUser() user: TokenPayload, @Param('examId', PositiveIntPipe) examId: number, @Body() body: UpdateExamDto) {
    return this.exams.update(user.sub, examId, body);
  }
  @Put(':examId/questions')
  @ApiOperation({ summary: 'Replace draft questions atomically; calculate total points on server' })
  replaceQuestions(@CurrentUser() user: TokenPayload, @Param('examId', PositiveIntPipe) examId: number, @Body() body: ReplaceExamQuestionsDto) {
    return this.exams.replaceQuestions(user.sub, examId, body.questions);
  }
  @Post(':examId/publish') @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish a complete exam and generate a unique join code' })
  publish(@CurrentUser() user: TokenPayload, @Param('examId', PositiveIntPipe) examId: number) {
    return this.exams.publish(user.sub, examId);
  }
}
