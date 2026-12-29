import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { TokenPayload } from '../../application/interfaces/token-service.interface.js';
import { USER_REPOSITORY, type UserRepository } from '../../domain/interfaces/user.repository.js';

@Injectable()
export class ActiveUserGuard implements CanActivate {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request & { user?: TokenPayload }>();
    const payload = request.user;
    if (!payload) {
      throw new UnauthorizedException('Authentication required');
    }

    const user = await this.users.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User account not found or inactive');
    }

    // Refresh role and email from the database so role changes take effect immediately.
    request.user = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return true;
  }
}
