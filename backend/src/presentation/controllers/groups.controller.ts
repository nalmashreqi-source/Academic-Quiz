import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { TokenPayload } from '../../application/interfaces/token-service.interface.js';
import { CreateGroupUseCase } from '../../application/use-cases/create-group.use-case.js';
import { DeleteGroupUseCase } from '../../application/use-cases/delete-group.use-case.js';
import { ListCourseGroupsUseCase } from '../../application/use-cases/list-course-groups.use-case.js';
import { UpdateGroupUseCase } from '../../application/use-cases/update-group.use-case.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { CurrentUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { CreateGroupDto, UpdateGroupDto } from '../dto/group.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';
import { PositiveIntPipe } from '../pipes/positive-int.pipe.js';

@ApiTags('groups')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
@Controller('courses/:courseId/groups')
export class GroupsController {
  constructor(
    private readonly createGroupUseCase: CreateGroupUseCase,
    private readonly listCourseGroupsUseCase: ListCourseGroupsUseCase,
    private readonly updateGroupUseCase: UpdateGroupUseCase,
    private readonly deleteGroupUseCase: DeleteGroupUseCase,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a group inside a course' })
  create(
    @Param('courseId', PositiveIntPipe) courseId: number,
    @Body() body: CreateGroupDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.createGroupUseCase.execute({
      courseId,
      name: body.name,
      description: body.description,
      actorId: user.sub,
      actorRole: user.role,
    });
  }

  @Get()
  @ApiOperation({ summary: 'List groups for a course with student and exam counts' })
  list(
    @Param('courseId', PositiveIntPipe) courseId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.listCourseGroupsUseCase.execute(courseId, user.sub, user.role);
  }

  @Patch(':groupId')
  @ApiOperation({ summary: 'Update a course group' })
  update(
    @Param('courseId', PositiveIntPipe) courseId: number,
    @Param('groupId', PositiveIntPipe) groupId: number,
    @Body() body: UpdateGroupDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.updateGroupUseCase.execute({
      courseId,
      groupId,
      name: body.name,
      description: body.description,
      actorId: user.sub,
      actorRole: user.role,
    });
  }

  @Delete(':groupId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an empty group with no linked students or exams' })
  remove(
    @Param('courseId', PositiveIntPipe) courseId: number,
    @Param('groupId', PositiveIntPipe) groupId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.deleteGroupUseCase.execute(courseId, groupId, user.sub, user.role);
  }
}
