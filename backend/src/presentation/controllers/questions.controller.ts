import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { TokenPayload } from '../../application/interfaces/token-service.interface.js';
import { CreateQuestionUseCase } from '../../application/use-cases/create-question.use-case.js';
import { DeleteQuestionUseCase } from '../../application/use-cases/delete-question.use-case.js';
import { GetQuestionUseCase } from '../../application/use-cases/get-question.use-case.js';
import { ListQuestionsUseCase } from '../../application/use-cases/list-questions.use-case.js';
import { UpdateQuestionUseCase } from '../../application/use-cases/update-question.use-case.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { CurrentUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { CreateQuestionDto, ListQuestionsQueryDto, UpdateQuestionDto } from '../dto/question.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';
import { PositiveIntPipe } from '../pipes/positive-int.pipe.js';

@ApiTags('questions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
@Controller('questions')
export class QuestionsController {
  constructor(
    private readonly createQuestionUseCase: CreateQuestionUseCase,
    private readonly listQuestionsUseCase: ListQuestionsUseCase,
    private readonly getQuestionUseCase: GetQuestionUseCase,
    private readonly updateQuestionUseCase: UpdateQuestionUseCase,
    private readonly deleteQuestionUseCase: DeleteQuestionUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List authorized question bank entries' })
  list(@Query() query: ListQuestionsQueryDto, @CurrentUser() user: TokenPayload) {
    return this.listQuestionsUseCase.execute(user.sub, user.role, query.courseId, query.search);
  }

  @Post()
  @ApiOperation({ summary: 'Create a multiple-choice question' })
  create(@Body() body: CreateQuestionDto, @CurrentUser() user: TokenPayload) {
    return this.createQuestionUseCase.execute({
      courseId: body.courseId,
      text: body.text,
      points: body.points,
      choices: body.choices,
      createdById: user.sub,
      actorRole: user.role,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an authorized question with its choices' })
  getOne(@Param('id', PositiveIntPipe) id: number, @CurrentUser() user: TokenPayload) {
    return this.getQuestionUseCase.execute(id, user.sub, user.role);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an unprotected question' })
  update(@Param('id', PositiveIntPipe) id: number, @Body() body: UpdateQuestionDto, @CurrentUser() user: TokenPayload) {
    return this.updateQuestionUseCase.execute({
      id,
      text: body.text,
      points: body.points,
      choices: body.choices,
      actorId: user.sub,
      actorRole: user.role,
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an unprotected question' })
  remove(@Param('id', PositiveIntPipe) id: number, @CurrentUser() user: TokenPayload) {
    return this.deleteQuestionUseCase.execute(id, user.sub, user.role);
  }
}
