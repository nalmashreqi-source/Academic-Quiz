import { Policy } from '@nestjs/authorization';
import { UserRole } from '../generated/prisma/client.js';
import type { AuthUser } from '../users/user.types.js';

@Policy()
export class RolePolicy {
  administrator(user: AuthUser) {
    return user.role === UserRole.ADMIN;
  }

  instructorOrAdmin(user: AuthUser) {
    return user.role === UserRole.INSTRUCTOR || user.role === UserRole.ADMIN;
  }

  studentOrAdmin(user: AuthUser) {
    return user.role === UserRole.STUDENT || user.role === UserRole.ADMIN;
  }
}
