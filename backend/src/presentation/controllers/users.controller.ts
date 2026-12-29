import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { TokenPayload } from '../../application/interfaces/token-service.interface.js';
import { GetUserByIdUseCase } from '../../application/use-cases/get-user-by-id.use-case.js';
import { ListUsersUseCase } from '../../application/use-cases/list-users.use-case.js';
import { UpdateUserRoleUseCase } from '../../application/use-cases/update-user-role.use-case.js';
import { UpdateUserStatusUseCase } from '../../application/use-cases/update-user-status.use-case.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import { CurrentUser } from '../decorators/current-user.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import {
  ListUsersQueryDto,
  UpdateUserRoleDto,
  UpdateUserStatusDto,
} from '../dto/users.dto.js';
import { ActiveUserGuard } from '../guards/active-user.guard.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';
import { PositiveIntPipe } from '../pipes/positive-int.pipe.js';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ActiveUserGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('users')
export class UsersController {
  constructor(
    private readonly listUsersUseCase: ListUsersUseCase,
    private readonly getUserByIdUseCase: GetUserByIdUseCase,
    private readonly updateUserRoleUseCase: UpdateUserRoleUseCase,
    private readonly updateUserStatusUseCase: UpdateUserStatusUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all users with optional role/status/search filter (ADMIN)' })
  list(@Query() query: ListUsersQueryDto) {
    return this.listUsersUseCase.execute({
      role: query.role,
      search: query.search,
      isActive: query.isActive,
    });
  }

  @Get(':userId')
  @ApiOperation({ summary: 'Get a user profile by ID including inactive users (ADMIN)' })
  getOne(@Param('userId', PositiveIntPipe) userId: number) {
    return this.getUserByIdUseCase.execute(userId);
  }

  @Patch(':userId/role')
  @ApiOperation({ summary: 'Update a user role (ADMIN; cannot change own role)' })
  updateRole(
    @Param('userId', PositiveIntPipe) userId: number,
    @Body() body: UpdateUserRoleDto,
    @CurrentUser() actor: TokenPayload,
  ) {
    return this.updateUserRoleUseCase.execute({
      targetUserId: userId,
      actorId: actor.sub,
      role: body.role,
    });
  }

  @Patch(':userId/status')
  @ApiOperation({ summary: 'Activate or deactivate a user account (ADMIN)' })
  updateStatus(
    @Param('userId', PositiveIntPipe) userId: number,
    @Body() body: UpdateUserStatusDto,
    @CurrentUser() actor: TokenPayload,
  ) {
    return this.updateUserStatusUseCase.execute({
      targetUserId: userId,
      actorId: actor.sub,
      isActive: body.isActive,
    });
  }
}
