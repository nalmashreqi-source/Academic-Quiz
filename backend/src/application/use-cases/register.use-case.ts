import { Inject, Injectable } from '@nestjs/common';
import type { PublicUser } from '../../domain/entities/user.entity.js';
import { UserRole } from '../../domain/enums/user-role.enum.js';
import {
  BadRequestDomainException,
  ConflictDomainException,
} from '../../domain/exceptions/domain.exception.js';
import { USER_REPOSITORY, type UserRepository } from '../../domain/interfaces/user.repository.js';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../interfaces/password-hasher.interface.js';
import { TOKEN_SERVICE, type TokenService } from '../interfaces/token-service.interface.js';

export interface RegisterCommand {
  email: string;
  fullName: string;
  password: string;
  role?: UserRole;
}

export interface AuthResponse {
  accessToken: string;
  user: PublicUser;
}

@Injectable()
export class RegisterUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly passwordHasher: PasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly tokenService: TokenService,
  ) {}

  async execute(command: RegisterCommand): Promise<AuthResponse> {
    const role = command.role ?? UserRole.STUDENT;
    if (role === UserRole.ADMIN) {
      throw new BadRequestDomainException('Self-registration as ADMIN is not allowed');
    }

    const email = command.email.trim().toLowerCase();
    const fullName = command.fullName.trim();
    if (fullName.length < 2) {
      throw new BadRequestDomainException('Full name must be at least 2 characters');
    }

    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new ConflictDomainException('An account with this email already exists');
    }

    const passwordHash = await this.passwordHasher.hash(command.password);
    const user = await this.users.create({
      email,
      fullName,
      passwordHash,
      role,
    });

    const accessToken = await this.tokenService.signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return { accessToken, user: user.toPublic() };
  }
}
