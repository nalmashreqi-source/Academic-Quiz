import { Body, Controller, Get, Param, ParseIntPipe, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { RolePolicy } from '../auth/role.policy.js';
import type { AuthUser } from './user.types.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @Can.Anyone()
  getMe(@CurrentUser() user: AuthUser) {
    return user;
  }

  @Get()
  @Can(RolePolicy, 'administrator')
  list() {
    return this.users.list();
  }

  @Patch(':id/role')
  @Can(RolePolicy, 'administrator')
  updateRole(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateUserRoleDto) {
    return this.users.updateRole(id, body.role);
  }
}
