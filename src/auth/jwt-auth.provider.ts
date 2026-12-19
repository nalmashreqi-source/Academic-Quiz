import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { UsersService } from '../users/users.service.js';

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider {
  constructor(private readonly users: UsersService, registry: AuthenticationRegistry) {
    super();
    registry.registerProvider(this);
  }

  validate({ sub }: JwtClaims) {
    const id = Number(sub);
    return Number.isSafeInteger(id) && id > 0 ? this.users.findById(id) : null;
  }
}
