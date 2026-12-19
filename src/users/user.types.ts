import { UserRole } from '../generated/prisma/client.js';

export interface AuthUser {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
  }
}
