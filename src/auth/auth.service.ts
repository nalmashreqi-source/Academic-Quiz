import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import type { AuthUser } from '../users/user.types.js';
import { UsersService } from '../users/users.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async register(input: { email: string; fullName: string; password: string }): Promise<AuthUser> {
    const passwordHash = await this.passwordHasher.hash(input.password);
    return this.users.createStudent({
      email: input.email,
      fullName: input.fullName,
      passwordHash,
    });
  }

  async signIn(email: string, password: string) {
    const found = await this.users.findCredentials(email);
    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.tokens.issue(String(found.user.id), { method: 'password' });
  }
}
