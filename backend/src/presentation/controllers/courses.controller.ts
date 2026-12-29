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
import { AssignStudentGroupUseCase } from '../../application/use-cases/assign-student-group.use-case.js';
import { CreateCourseUseCase } from '../../application/use-cases/create-course.use-case.js';
import { DeleteCourseUseCase } from '../../application/use-cases/delete-course.use-case.js';
import { EnrollStudentUseCase } from '../../application/use-cases/enroll-student.use-case.js';
import { GetCourseUseCase } from '../../application/use-cases/get-course.use-case.js';
import { ListCourseStudentsUseCase } from '../../application/use-cases/list-course-students.use-case.js';
import { ListCoursesUseCase } from '../../application/use-cases/list-courses.use-case.js';
import { UnenrollStudentUseCase } from '../../application/use-cases/unenroll-student.use-case.js';
import { UpdateCourseUseCase } from '../../application/use-cases/update-course.use-case.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { CurrentUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { CreateCourseDto, EnrollStudentDto, UpdateCourseDto } from '../dto/course.dto.js';
import { AssignStudentGroupDto } from '../dto/group.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';
import { PositiveIntPipe } from '../pipes/positive-int.pipe.js';

@ApiTags('courses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('courses')
export class CoursesController {
  constructor(
    private readonly createCourseUseCase: CreateCourseUseCase,
    private readonly listCoursesUseCase: ListCoursesUseCase,
    private readonly getCourseUseCase: GetCourseUseCase,
    private readonly updateCourseUseCase: UpdateCourseUseCase,
    private readonly deleteCourseUseCase: DeleteCourseUseCase,
    private readonly enrollStudentUseCase: EnrollStudentUseCase,
    private readonly listCourseStudentsUseCase: ListCourseStudentsUseCase,
    private readonly unenrollStudentUseCase: UnenrollStudentUseCase,
    private readonly assignStudentGroupUseCase: AssignStudentGroupUseCase,
  ) {}

  @Post()
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a new course (FR-02)' })
  create(@Body() body: CreateCourseDto, @CurrentUser() user: TokenPayload) {
    return this.createCourseUseCase.execute({
      ...body,
      instructorId: user.sub,
    });
  }

  @Get()
  @ApiOperation({ summary: 'List courses owned by instructor or enrolled by student (FR-02)' })
  list(@CurrentUser() user: TokenPayload) {
    return this.listCoursesUseCase.execute(user.sub, user.role);
  }

  @Get(':courseId')
  @ApiOperation({ summary: 'Get a single course with access check (FR-02)' })
  getOne(
    @Param('courseId', PositiveIntPipe) courseId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.getCourseUseCase.execute(courseId, user.sub, user.role);
  }

  @Patch(':courseId')
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update a course (owner or admin only, FR-02)' })
  update(
    @Param('courseId', PositiveIntPipe) courseId: number,
    @Body() body: UpdateCourseDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.updateCourseUseCase.execute({
      courseId,
      userId: user.sub,
      role: user.role,
      ...body,
    });
  }

  @Delete(':courseId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete a course (owner or admin only)' })
  remove(
    @Param('courseId', PositiveIntPipe) courseId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.deleteCourseUseCase.execute(courseId, user.sub, user.role);
  }

  @Post(':courseId/students')
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Enroll an existing student into a course by email (FR-03)' })
  enrollStudent(
    @Param('courseId', PositiveIntPipe) courseId: number,
    @Body() body: EnrollStudentDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.enrollStudentUseCase.execute({
      courseId,
      studentEmail: body.email,
      actorId: user.sub,
      actorRole: user.role,
    });
  }

  @Get(':courseId/students')
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'List students enrolled in a course (FR-03)' })
  listStudents(
    @Param('courseId', PositiveIntPipe) courseId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.listCourseStudentsUseCase.execute(courseId, user.sub, user.role);
  }

  @Patch(':courseId/students/:studentId/group')
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Assign, move, or remove an enrolled student group' })
  assignStudentGroup(
    @Param('courseId', PositiveIntPipe) courseId: number,
    @Param('studentId', PositiveIntPipe) studentId: number,
    @Body() body: AssignStudentGroupDto,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.assignStudentGroupUseCase.execute({
      courseId,
      studentId,
      groupId: body.groupId,
      actorId: user.sub,
      actorRole: user.role,
    });
  }

  @Delete(':courseId/students/:studentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Remove a student from a course (FR-03)' })
  unenrollStudent(
    @Param('courseId', PositiveIntPipe) courseId: number,
    @Param('studentId', PositiveIntPipe) studentId: number,
    @CurrentUser() user: TokenPayload,
  ) {
    return this.unenrollStudentUseCase.execute(courseId, studentId, user.sub, user.role);
  }
}
