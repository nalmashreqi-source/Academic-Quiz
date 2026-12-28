import type { UserRole } from '../../domain/enums/user-role.enum.js';

export interface TokenPayload {
  sub: number;
  email: string;
  role: UserRole;
}

export interface TokenService {
  signAccessToken(payload: TokenPayload): Promise<string>;
  verifyAccessToken(token: string): Promise<TokenPayload>;
}

export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');
