import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { TokenPayload } from '../../application/interfaces/token-service.interface.js';
import { GetInstructorWorkspaceUseCase } from '../../application/use-cases/get-instructor-workspace.use-case.js';
import { GetWorkspaceOverviewUseCase } from '../../application/use-cases/get-workspace-overview.use-case.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { CurrentUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { ActiveUserGuard } from '../guards/active-user.guard.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';

@ApiTags('workspace')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ActiveUserGuard, RolesGuard)
@Controller('workspace')
export class WorkspaceController {
  constructor(
    private readonly getWorkspaceOverviewUseCase: GetWorkspaceOverviewUseCase,
    private readonly getInstructorWorkspaceUseCase: GetInstructorWorkspaceUseCase,
  ) {}

  @Get('overview')
  @ApiOperation({ summary: 'Get role-tailored workspace metrics and course summaries' })
  overview(@CurrentUser() user: TokenPayload) {
    return this.getWorkspaceOverviewUseCase.execute(user.sub);
  }

  @Get('instructor')
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get instructor workspace readiness summary and owned courses' })
  instructorWorkspace(@CurrentUser() user: TokenPayload) {
    return this.getInstructorWorkspaceUseCase.execute(user.sub);
  }
}
