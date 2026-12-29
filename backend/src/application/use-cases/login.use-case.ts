import { Inject, Injectable } from '@nestjs/common';
import { UnauthorizedDomainException } from '../../domain/exceptions/domain.exception.js';
import { USER_REPOSITORY, type UserRepository } from '../../domain/interfaces/user.repository.js';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../interfaces/password-hasher.interface.js';
import { TOKEN_SERVICE, type TokenService } from '../interfaces/token-service.interface.js';
import type { AuthResponse } from './register.use-case.js';

// Precomputed dummy salt+key format so unknown-email logins still run password verification.
const DUMMY_PASSWORD_HASH = `${'0'.repeat(32)}:${'0'.repeat(128)}`;

export interface LoginCommand {
  email: string;
  password: string;
}

@Injectable()
export class LoginUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly passwordHasher: PasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly tokenService: TokenService,
  ) {}

  async execute(command: LoginCommand): Promise<AuthResponse> {
    const email = command.email.trim().toLowerCase();
    const user = await this.users.findByEmail(email);
    const isPasswordValid = await this.passwordHasher.verify(
      command.password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );
    if (!user || !isPasswordValid) {
      throw new UnauthorizedDomainException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedDomainException('Account is inactive');
    }

    const accessToken = await this.tokenService.signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return { accessToken, user: user.toPublic() };
  }
}
